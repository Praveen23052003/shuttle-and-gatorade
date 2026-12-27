import { useState, useEffect, useCallback, useRef } from 'react';
import { onValue, ref, remove, set } from 'firebase/database';
import { database, isFirebaseConfigured } from './firebase';
import {
  computeLiveStateHash,
  hydrateLivePayload,
  INITIAL_MATCH_DRAFT,
  INITIAL_SHUFFLER_STATE,
  loadLocalMatchDraft,
  loadLocalShufflerState,
  loadRoomId,
  sanitizeForFirebase,
  sanitizeRoomId,
  saveLocalMatchDraft,
  saveLocalShufflerState,
  saveRoomId,
} from './utils/firebaseSync';
import type {
  AppState,
  BetMode,
  CourtSlots,
  DebtRecord,
  MatchDraftState,
  PairwiseDebt,
  ShufflerState,
} from './types';
import { 
  loadAppState, 
  saveAppState, 
  clearSettledHistory as cleanSettledHistoryStorage,
  clearAllData as resetStorage
} from './utils/storage';
import { 
  calculateMatchDebts, 
  computeNetPairwiseDebts, 
  computePlayerStats 
} from './utils/engine';
import { Navbar, type TabType } from './components/Navbar';
import { MatchSetup } from './components/MatchSetup';
import { Shuffler } from './components/Shuffler';
import { PairwiseLedger } from './components/PairwiseLedger';
import { Leaderboard } from './components/Leaderboard';
import { MatchHistory } from './components/MatchHistory';
import { BackupManager } from './components/BackupManager';
import { SettleModal } from './components/SettleModal';
import { RosterManager } from './components/RosterManager';
import { CustomBetModal } from './components/CustomBetModal';
import { ToastContainer, type ToastMessage } from './components/Toast';
import { SplashScreen } from './components/SplashScreen';

function buildDefaultCourtSlots(appState: AppState): CourtSlots {
  const active = appState.players.filter((p) => !p.archived);
  const selectedIds = appState.selectedSessionPlayerIds || active.map((p) => p.id);
  const sessionActive = active.filter((p) => selectedIds.includes(p.id));
  const source = sessionActive.length >= 4 ? sessionActive : active;
  if (source.length >= 4) {
    return {
      a1: source[0].id,
      a2: source[1].id,
      b1: source[2].id,
      b2: source[3].id,
    };
  }
  return { a1: '', a2: '', b1: '', b2: '' };
}

function clearPlayerFromCourtSlots(slots: CourtSlots | undefined, playerId: string): CourtSlots | undefined {
  if (!slots) return slots;
  return {
    a1: slots.a1 === playerId ? '' : slots.a1,
    a2: slots.a2 === playerId ? '' : slots.a2,
    b1: slots.b1 === playerId ? '' : slots.b1,
    b2: slots.b2 === playerId ? '' : slots.b2,
  };
}

export function App() {
  const clientIdRef = useRef<string>(
    `client_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
  );
  const isRemoteUpdateRef = useRef<boolean>(false);
  const lastSyncedHashRef = useRef<string>('');
  const pendingLocalSyncRef = useRef<boolean>(false);
  const suppressAutoSeedRef = useRef<boolean>(false);
  const hasSyncedSnapshotRef = useRef<boolean>(false);
  const hasInitialSyncRef = useRef<boolean>(false);
  const isInitialMountRef = useRef<boolean>(true);

  const isConnectedRef = useRef<boolean>(false);
  const [roomId, setRoomId] = useState<string>(() => loadRoomId());
  const [isFirebaseConnected, setIsFirebaseConnected] = useState<boolean>(false);

  const [state, setState] = useState<AppState>(() => {
    const loaded = loadAppState();
    if (!loaded.selectedSessionPlayerIds || loaded.selectedSessionPlayerIds.length === 0) {
      loaded.selectedSessionPlayerIds = loaded.players.filter((p) => !p.archived).map((p) => p.id);
    }
    if (!loaded.courtSlots) {
      loaded.courtSlots = buildDefaultCourtSlots(loaded);
    }
    return loaded;
  });

  // Lifted Play page draft state (persists across tab switches and syncs live scores via Firebase)
  const [matchDraft, setMatchDraft] = useState<MatchDraftState>(() => loadLocalMatchDraft());

  // Lifted Shuffler state (persists across tab switches and syncs team shuffles via Firebase)
  const [shufflerState, setShufflerState] = useState<ShufflerState>(() => loadLocalShufflerState());

  const [activeTab, setActiveTab] = useState<TabType>('match');
  const [selectedDebtForSettle, setSelectedDebtForSettle] = useState<PairwiseDebt | null>(null);
  const [showDebtsModal, setShowDebtsModal] = useState<boolean>(false);
  const [showRosterModal, setShowRosterModal] = useState<boolean>(false);
  const [showCustomBetModal, setShowCustomBetModal] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const stateRef = useRef(state);
  const matchDraftRef = useRef(matchDraft);
  const shufflerStateRef = useRef(shufflerState);
  stateRef.current = state;
  matchDraftRef.current = matchDraft;
  shufflerStateRef.current = shufflerState;

  const pushToFirebase = useCallback(
    (
      nextRoomId: string,
      nextAppState: AppState,
      nextDraft: MatchDraftState,
      nextShuffler: ShufflerState
    ) => {
      if (!database || !isFirebaseConfigured) return;
      const roomStateRef = ref(database, `rooms/${nextRoomId}/state`);
      const payload = sanitizeForFirebase({
        appState: nextAppState,
        matchDraft: nextDraft,
        shufflerState: nextShuffler,
        updatedAt: Date.now(),
        clientId: clientIdRef.current,
      });

      set(roomStateRef, payload).catch((err) => {
        console.error('Firebase set() failed, keeping local cache:', err);
        pendingLocalSyncRef.current = true;
      });
    },
    []
  );

  // Monitor Firebase connection status (.info/connected) & flush offline queue on reconnect
  useEffect(() => {
    if (!database || !isFirebaseConfigured) {
      isConnectedRef.current = false;
      return;
    }

    const connectedRef = ref(database, '.info/connected');
    const unsubscribe = onValue(connectedRef, (snap) => {
      const connected = Boolean(snap.val());
      isConnectedRef.current = connected;
      setIsFirebaseConnected(connected);

      if (connected && pendingLocalSyncRef.current && hasInitialSyncRef.current) {
        pendingLocalSyncRef.current = false;
        const hash = computeLiveStateHash(
          stateRef.current,
          matchDraftRef.current,
          shufflerStateRef.current
        );
        lastSyncedHashRef.current = hash;
        pushToFirebase(
          roomId,
          stateRef.current,
          matchDraftRef.current,
          shufflerStateRef.current
        );
      }
    });

    return () => unsubscribe();
  }, [roomId, pushToFirebase]);

  // Subscribe to live room state from Firebase Realtime Database
  useEffect(() => {
    if (!database || !isFirebaseConfigured) return;

    hasSyncedSnapshotRef.current = false;
    hasInitialSyncRef.current = false;
    const roomStateRef = ref(database, `rooms/${roomId}/state`);
    const unsubscribe = onValue(
      roomStateRef,
      (snapshot) => {
        const rawVal = snapshot.val();
        if (rawVal === null || rawVal === undefined) {
          if (suppressAutoSeedRef.current) {
            suppressAutoSeedRef.current = false;
            hasSyncedSnapshotRef.current = false;
            hasInitialSyncRef.current = true;
            return;
          }

          // If this room previously had live data, another device called remove() to wipe matches
          if (hasSyncedSnapshotRef.current) {
            hasSyncedSnapshotRef.current = false;
            hasInitialSyncRef.current = true;
            const wipedState: AppState = {
              ...stateRef.current,
              version: 1,
              matches: [],
              settlements: [],
            };
            const resetDraft: MatchDraftState = { ...INITIAL_MATCH_DRAFT };
            const resetShuffler: ShufflerState = { ...INITIAL_SHUFFLER_STATE };
            lastSyncedHashRef.current = computeLiveStateHash(
              wipedState,
              resetDraft,
              resetShuffler
            );
            isRemoteUpdateRef.current = true;
            saveAppState(wipedState);
            saveLocalMatchDraft(resetDraft);
            saveLocalShufflerState(resetShuffler);
            setState(wipedState);
            setMatchDraft(resetDraft);
            setShufflerState(resetShuffler);
            return;
          }

          // Brand new room on initial load: seed it with current local state
          hasInitialSyncRef.current = true;
          hasSyncedSnapshotRef.current = true;
          const initialHash = computeLiveStateHash(
            stateRef.current,
            matchDraftRef.current,
            shufflerStateRef.current
          );
          lastSyncedHashRef.current = initialHash;
          pushToFirebase(
            roomId,
            stateRef.current,
            matchDraftRef.current,
            shufflerStateRef.current
          );
          return;
        }

        hasInitialSyncRef.current = true;
        hasSyncedSnapshotRef.current = true;
        const hydrated = hydrateLivePayload(rawVal);
        if (!hydrated) return;

        // Ignore echoes from this exact tab or identical state snapshots
        const incomingHash = computeLiveStateHash(
          hydrated.appState,
          hydrated.matchDraft,
          hydrated.shufflerState
        );
        if (
          hydrated.clientId === clientIdRef.current ||
          incomingHash === lastSyncedHashRef.current
        ) {
          return;
        }

        lastSyncedHashRef.current = incomingHash;
        isRemoteUpdateRef.current = true;

        saveAppState(hydrated.appState);
        saveLocalMatchDraft(hydrated.matchDraft);
        saveLocalShufflerState(hydrated.shufflerState);

        setState(hydrated.appState);
        setMatchDraft(hydrated.matchDraft);
        setShufflerState(hydrated.shufflerState);
      },
      (error) => {
        console.error('Firebase onValue listener error:', error);
      }
    );

    return () => unsubscribe();
  }, [roomId, pushToFirebase]);

  // Keep localStorage mirrored & push local updates to Firebase (skipping initial mount, remote echoes & pre-sync state)
  useEffect(() => {
    saveAppState(state);
    saveLocalMatchDraft(matchDraft);
    saveLocalShufflerState(shufflerState);

    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }

    if (isRemoteUpdateRef.current) {
      isRemoteUpdateRef.current = false;
      return;
    }

    const nextHash = computeLiveStateHash(state, matchDraft, shufflerState);
    if (nextHash === lastSyncedHashRef.current) {
      return;
    }

    if (isFirebaseConfigured && !hasInitialSyncRef.current) {
      // Wait for the initial cloud snapshot before pushing so we never overwrite a live room
      pendingLocalSyncRef.current = true;
      return;
    }

    lastSyncedHashRef.current = nextHash;
    if (!isConnectedRef.current) {
      pendingLocalSyncRef.current = true;
    }
    pushToFirebase(roomId, state, matchDraft, shufflerState);
  }, [state, matchDraft, shufflerState, roomId, pushToFirebase]);

  const courtSlots: CourtSlots = state.courtSlots || { a1: '', a2: '', b1: '', b2: '' };

  const handleUpdateCourtSlots = useCallback(
    (updater: CourtSlots | ((prev: CourtSlots) => CourtSlots)) => {
      setState((prev) => {
        const currentSlots = prev.courtSlots || { a1: '', a2: '', b1: '', b2: '' };
        const nextSlots = typeof updater === 'function' ? updater(currentSlots) : updater;
        return {
          ...prev,
          courtSlots: nextSlots,
        };
      });
    },
    []
  );

  // Toast helper
  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `toast_${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Compute live derived data
  const netDebts = computeNetPairwiseDebts(state.players, state.matches, state.settlements);
  const playerStats = computePlayerStats(state.players, state.matches, state.settlements);
  const totalDebtsAmount = netDebts.reduce((sum, d) => sum + d.amount, 0);

  // Active session player management
  const sessionPlayerIds = state.selectedSessionPlayerIds || state.players.filter((p) => !p.archived).map((p) => p.id);

  const handleToggleSessionPlayer = (playerId: string) => {
    setState((prev) => {
      const current = prev.selectedSessionPlayerIds || prev.players.map((p) => p.id);
      const updated = current.includes(playerId)
        ? current.filter((id) => id !== playerId)
        : [...current, playerId];
      return {
        ...prev,
        selectedSessionPlayerIds: updated,
      };
    });
  };

  const handleSelectAllSessionPlayers = () => {
    setState((prev) => ({
      ...prev,
      selectedSessionPlayerIds: prev.players.filter((p) => !p.archived).map((p) => p.id),
    }));
    addToast('All active players checked in for session! 🏸', 'info');
  };

  const handleClearSessionPlayers = () => {
    setState((prev) => ({
      ...prev,
      selectedSessionPlayerIds: [],
    }));
  };

  // Actions
  const handleRecordMatch = (params: {
    teamA: { slot1PlayerId: string; slot2PlayerId: string };
    teamB: { slot1PlayerId: string; slot2PlayerId: string };
    winner: 'teamA' | 'teamB';
    stake: number;
    slot1Stake?: number;
    slot2Stake?: number;
    mode: BetMode;
    scoreA?: number;
    scoreB?: number;
    notes?: string;
    sideBets?: DebtRecord[];
    hasCustomBets?: boolean;
  }) => {
    const matchId = `match_${Date.now()}`;
    const debtsGenerated = calculateMatchDebts(
      params.teamA,
      params.teamB,
      params.winner,
      params.stake,
      params.mode,
      params.slot1Stake,
      params.slot2Stake,
      params.sideBets
    );

    const newMatch = {
      id: matchId,
      timestamp: Date.now(),
      teamA: params.teamA,
      teamB: params.teamB,
      winner: params.winner,
      stake: params.stake,
      slot1Stake: params.slot1Stake,
      slot2Stake: params.slot2Stake,
      mode: params.mode,
      scoreA: params.scoreA,
      scoreB: params.scoreB,
      notes: params.notes,
      debtsGenerated,
      hasCustomBets: params.hasCustomBets,
    };

    setState((prev) => ({
      ...prev,
      matches: [...prev.matches, newMatch],
    }));

    addToast('Match recorded & Gatorade bets generated! ⚡', 'success');
  };

  // Add individual / custom raised bet directly
  const handleAddCustomBet = (
    debtorId: string,
    creditorId: string,
    amount: number,
    reason: string
  ) => {
    const playerMap = new Map(state.players.map((p) => [p.id, p.name]));
    const debtorName = playerMap.get(debtorId) || 'Player';
    const creditorName = playerMap.get(creditorId) || 'Player';

    const matchId = `custom_bet_${Date.now()}`;
    const syntheticMatch = {
      id: matchId,
      timestamp: Date.now(),
      teamA: {
        slot1PlayerId: creditorId,
        slot2PlayerId: creditorId,
      },
      teamB: {
        slot1PlayerId: debtorId,
        slot2PlayerId: debtorId,
      },
      winner: 'teamA' as const,
      stake: amount,
      mode: 'strict_slots' as const,
      notes: `Custom / Raised Bet: ${reason}`,
      isManualAdjustment: true,
      debtsGenerated: [
        {
          debtorId,
          creditorId,
          amount,
          reason,
        },
      ],
    };

    setState((prev) => ({
      ...prev,
      matches: [...prev.matches, syntheticMatch],
    }));

    addToast(`Added: ${debtorName} owes ${creditorName} ${amount} 🍾 (${reason})`, 'success');
  };

  const handleUndoLastMatch = () => {
    if (state.matches.length === 0) return;

    setState((prev) => {
      const updatedMatches = [...prev.matches];
      updatedMatches.pop(); // Revert the last match
      return {
        ...prev,
        matches: updatedMatches,
      };
    });

    addToast('Last match cleanly undone and balances recalculated!', 'info');
  };

  const handleDeleteMatch = (matchId: string) => {
    setState((prev) => ({
      ...prev,
      matches: prev.matches.filter((m) => m.id !== matchId),
    }));
    addToast('Match record deleted and balances recalculated! 🗑️', 'info');
  };

  const handleConfirmSettle = (
    debtorId: string,
    creditorId: string,
    amount: number,
    note?: string
  ) => {
    const newSettlement = {
      id: `settle_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      timestamp: Date.now(),
      debtorId,
      creditorId,
      amount,
      note,
    };

    setState((prev) => ({
      ...prev,
      settlements: [...prev.settlements, newSettlement],
    }));

    addToast(`Settled ${amount} Gatorade(s) successfully! 🍾`, 'success');
  };

  const handleQuickSettleOne = (debt: PairwiseDebt) => {
    handleConfirmSettle(debt.debtorId, debt.creditorId, 1, 'Quick settle 1 bottle');
  };

  const handleAddPlayer = (name: string): boolean => {
    const trimmed = name.trim();
    if (!trimmed) return false;

    // Check duplicate case-insensitively
    const exists = state.players.some(
      (p) => p.name.trim().toLowerCase() === trimmed.toLowerCase()
    );

    if (exists) {
      return false;
    }

    const newId = `p_${Date.now()}_${trimmed.toLowerCase().replace(/\s+/g, '_')}`;
    const newPlayer = {
      id: newId,
      name: trimmed,
      createdAt: Date.now(),
      archived: false,
    };

    setState((prev) => ({
      ...prev,
      players: [...prev.players, newPlayer],
      selectedSessionPlayerIds: [...(prev.selectedSessionPlayerIds || []), newId],
    }));

    addToast(`Player "${trimmed}" added to roster & session! 🏸`, 'success');
    return true;
  };

  const handleArchivePlayer = (playerId: string): boolean => {
    const stat = playerStats.find((s) => s.playerId === playerId);
    if (!stat || stat.toGive > 0 || stat.toReceive > 0 || stat.netBalance !== 0) {
      addToast('Cannot archive a player with pending Gatorade debts!', 'error');
      return false;
    }

    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, archived: true } : p
      ),
      selectedSessionPlayerIds: (prev.selectedSessionPlayerIds || []).filter((id) => id !== playerId),
      courtSlots: clearPlayerFromCourtSlots(prev.courtSlots, playerId),
    }));

    addToast('Player archived from active roster.', 'info');
    return true;
  };

  const handleDeletePlayer = (playerId: string): boolean => {
    const targetPlayer = state.players.find((p) => p.id === playerId);
    if (!targetPlayer) return false;

    // Check if player has pending debts
    const stat = playerStats.find((s) => s.playerId === playerId);
    if (stat && (stat.toGive > 0 || stat.toReceive > 0 || stat.netBalance !== 0)) {
      addToast(`Cannot remove "${targetPlayer.name}": has active Gatorade debts! Settle debts first.`, 'error');
      return false;
    }

    // Check if player has any recorded matches
    const hasMatches = state.matches.some(
      (m) =>
        m.teamA.slot1PlayerId === playerId ||
        m.teamA.slot2PlayerId === playerId ||
        m.teamB.slot1PlayerId === playerId ||
        m.teamB.slot2PlayerId === playerId
    );

    if (!hasMatches) {
      // Never played a match: clean delete
      setState((prev) => ({
        ...prev,
        players: prev.players.filter((p) => p.id !== playerId),
        selectedSessionPlayerIds: (prev.selectedSessionPlayerIds || []).filter((id) => id !== playerId),
        courtSlots: clearPlayerFromCourtSlots(prev.courtSlots, playerId),
      }));
      addToast(`Removed "${targetPlayer.name}" from attendance & roster! 🗑️`, 'info');
    } else {
      // Has match history: archive safely
      setState((prev) => ({
        ...prev,
        players: prev.players.map((p) => (p.id === playerId ? { ...p, archived: true } : p)),
        selectedSessionPlayerIds: (prev.selectedSessionPlayerIds || []).filter((id) => id !== playerId),
        courtSlots: clearPlayerFromCourtSlots(prev.courtSlots, playerId),
      }));
      addToast(`Removed "${targetPlayer.name}" from attendance! 📦`, 'info');
    }
    return true;
  };

  const handleUnarchivePlayer = (playerId: string) => {
    setState((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === playerId ? { ...p, archived: false } : p
      ),
      selectedSessionPlayerIds: [...(prev.selectedSessionPlayerIds || []), playerId],
    }));
    addToast('Player restored to active roster.', 'success');
  };

  const handleClearSettledHistory = () => {
    const updated = cleanSettledHistoryStorage(state);
    setState(updated);
    addToast('Settled history cleared! Active debts preserved. 🧹', 'success');
  };

  const handleResetAllData = () => {
    const fresh = resetStorage();
    fresh.courtSlots = buildDefaultCourtSlots(fresh);
    setState(fresh);
    setMatchDraft({
      useIndividualStakes: false,
      baseStake: 1,
      slot1Stake: 1,
      slot2Stake: 1,
      mode: 'strict_slots',
      winner: null,
      scoreA: '',
      scoreB: '',
      notes: '',
      sideBets: [],
    });
    setShufflerState({
      shuffledMatches: [],
      restingPlayer: null,
      soloTeam: null,
      shuffleCount: 0,
      lastPairKeys: [],
      lastMatchupKeys: [],
      recentBenchIds: [],
    });
    addToast('Clean season reset complete! All data wiped. 🔄', 'info');
  };

  const handleRestoreState = (restored: AppState) => {
    const withCourtSlots: AppState = restored.courtSlots
      ? restored
      : { ...restored, courtSlots: buildDefaultCourtSlots(restored) };
    setState(withCourtSlots);
    saveAppState(withCourtSlots);
  };

  const handleChangeRoomId = (nextRaw: string) => {
    const nextRoom = sanitizeRoomId(nextRaw);
    if (nextRoom === roomId) return;
    hasSyncedSnapshotRef.current = false;
    hasInitialSyncRef.current = false;
    lastSyncedHashRef.current = '';
    pendingLocalSyncRef.current = false;
    saveRoomId(nextRoom);
    setRoomId(nextRoom);
    addToast(`Switched live room to #${nextRoom} 🔄`, 'info');
  };

  const handleClearCloudMatches = async () => {
    const cleanState: AppState = {
      ...state,
      version: 1,
      matches: [],
      settlements: [],
    };
    const cleanDraft: MatchDraftState = { ...INITIAL_MATCH_DRAFT };
    const cleanShuffler: ShufflerState = { ...INITIAL_SHUFFLER_STATE };

    suppressAutoSeedRef.current = true;
    lastSyncedHashRef.current = computeLiveStateHash(
      cleanState,
      cleanDraft,
      cleanShuffler
    );

    if (database && isFirebaseConfigured) {
      try {
        await remove(ref(database, `rooms/${roomId}`));
      } catch (err) {
        console.error('Failed to remove Firebase room node:', err);
        addToast('Cloud clear failed (offline?), cleared local matches only.', 'error');
      }
    }

    saveAppState(cleanState);
    saveLocalMatchDraft(cleanDraft);
    saveLocalShufflerState(cleanShuffler);
    setState(cleanState);
    setMatchDraft(cleanDraft);
    setShufflerState(cleanShuffler);

    addToast(`Cleared cloud room #${roomId} & local match history! Roster kept intact. 🧹`, 'success');
  };

  return (
    <div className="min-h-screen bg-[#060609] text-zinc-100 flex flex-col font-sans selection:bg-orange-500 selection:text-white relative overflow-x-hidden">
      {/* Looping Full-Quality Video Background */}
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
        aria-hidden="true"
        className="fixed inset-0 w-screen h-[100dvh] min-w-full min-h-full object-cover object-center pointer-events-none z-0 opacity-100 transform-gpu contrast-[1.04] saturate-[1.06]"
        style={{ imageRendering: 'auto' }}
      >
        <source src="/background.mp4" type="video/mp4" />
      </video>
      {/* Light Edge Scrim to Keep Full Video Crispness While Preserving UI Contrast */}
      <div className="fixed inset-0 bg-gradient-to-b from-black/25 via-black/15 to-black/35 pointer-events-none z-0" />

      {/* Dynamic Ambient Background Glows */}
      <div className="fixed -top-32 -left-32 w-96 h-96 rounded-full bg-cyan-500/[0.08] blur-[120px] pointer-events-none z-0" />
      <div className="fixed top-1/4 -right-32 w-96 h-96 rounded-full bg-orange-500/[0.09] blur-[130px] pointer-events-none z-0" />
      <div className="fixed -bottom-32 left-1/3 w-96 h-96 rounded-full bg-purple-600/[0.07] blur-[140px] pointer-events-none z-0" />

      {/* Animated Opening Splash Screen */}
      <SplashScreen />

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      {/* Navigation Header & Mobile Bottom Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        pendingDebtsCount={netDebts.length}
        totalDebtsAmount={totalDebtsAmount}
        onOpenDebts={() => setShowDebtsModal(true)}
        isSynced={isFirebaseConnected}
        roomId={roomId}
        onChangeRoomId={handleChangeRoomId}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-2 sm:px-4 py-2 pb-24 md:pb-8 relative z-10">
        {activeTab === 'match' && (
          <MatchSetup
            players={state.players}
            selectedSessionPlayerIds={sessionPlayerIds}
            onToggleSessionPlayer={handleToggleSessionPlayer}
            onSelectAllSessionPlayers={handleSelectAllSessionPlayers}
            onClearSessionPlayers={handleClearSessionPlayers}
            courtSlots={courtSlots}
            onUpdateCourtSlots={handleUpdateCourtSlots}
            matchDraft={matchDraft}
            onUpdateMatchDraft={setMatchDraft}
            onRecordMatch={handleRecordMatch}
            onOpenRoster={() => setShowRosterModal(true)}
            onAddPlayer={handleAddPlayer}
            onDeletePlayer={handleDeletePlayer}
          />
        )}

        {activeTab === 'shuffler' && (
          <Shuffler
            players={state.players}
            matches={state.matches}
            selectedSessionPlayerIds={sessionPlayerIds}
            onToggleSessionPlayer={handleToggleSessionPlayer}
            onSelectAllSessionPlayers={handleSelectAllSessionPlayers}
            onClearSessionPlayers={handleClearSessionPlayers}
            shufflerState={shufflerState}
            onUpdateShufflerState={setShufflerState}
            onOpenRoster={() => setShowRosterModal(true)}
            onAddPlayer={handleAddPlayer}
            onDeletePlayer={handleDeletePlayer}
          />
        )}

        {activeTab === 'board' && (
          <Leaderboard
            playerStats={playerStats}
            players={state.players}
            onAddPlayer={handleAddPlayer}
            onArchivePlayer={handleArchivePlayer}
          />
        )}

        {activeTab === 'history' && (
          <MatchHistory
            matches={state.matches}
            players={state.players}
            onUndoLastMatch={handleUndoLastMatch}
            onDeleteMatch={handleDeleteMatch}
          />
        )}

        {activeTab === 'backup' && (
          <BackupManager
            state={state}
            roomId={roomId}
            onRestoreState={handleRestoreState}
            onClearSettledHistory={handleClearSettledHistory}
            onResetAllData={handleResetAllData}
            onClearCloudMatches={handleClearCloudMatches}
            onShowToast={addToast}
          />
        )}
      </main>

      {/* Settle Modal */}
      {selectedDebtForSettle && (
        <SettleModal
          key={`${selectedDebtForSettle.debtorId}-${selectedDebtForSettle.creditorId}-${selectedDebtForSettle.amount}`}
          debt={selectedDebtForSettle}
          onClose={() => setSelectedDebtForSettle(null)}
          onConfirm={handleConfirmSettle}
        />
      )}

      {/* Custom Raised Bet Modal */}
      {showCustomBetModal && (
        <CustomBetModal
          players={state.players}
          onClose={() => setShowCustomBetModal(false)}
          onAddCustomBet={handleAddCustomBet}
        />
      )}

      {/* Debts / Settlement Modal (Accessible via top navbar bottle badge) */}
      {showDebtsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl w-full max-w-lg p-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <PairwiseLedger
              debts={netDebts}
              onOpenSettleModal={(debt) => {
                setShowDebtsModal(false);
                setSelectedDebtForSettle(debt);
              }}
              onQuickSettleOne={handleQuickSettleOne}
              onOpenCustomBetModal={() => {
                setShowDebtsModal(false);
                setShowCustomBetModal(true);
              }}
            />
            <button
              type="button"
              onClick={() => setShowDebtsModal(false)}
              className="mt-3 w-full py-2.5 px-3 rounded-xl border border-[#2a2a38] text-zinc-300 font-semibold text-xs hover:bg-[#1e1e28] transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Roster Management Modal */}
      {showRosterModal && (
        <RosterManager
          players={state.players}
          playerStats={playerStats}
          onClose={() => setShowRosterModal(false)}
          onAddPlayer={handleAddPlayer}
          onArchivePlayer={handleArchivePlayer}
          onUnarchivePlayer={handleUnarchivePlayer}
        />
      )}
    </div>
  );
}

export default App;

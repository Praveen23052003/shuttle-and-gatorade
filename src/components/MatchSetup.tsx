import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import type { Player, BetMode, DebtRecord, CourtSlots, MatchDraftState } from '../types';
import { 
  Minus, 
  Plus, 
  Trophy, 
  Wine, 
  Zap, 
  Info, 
  ArrowRightLeft,
  Users,
  Check,
  UserPlus,
  X,
  RotateCcw,
  ChevronDown,
  Sparkles
} from 'lucide-react';

interface SlotPlayerDropdownProps {
  ariaLabel: string;
  value: string;
  players: Player[];
  courtSlots: CourtSlots;
  accentColor: 'sky' | 'orange';
  onSelect: (playerId: string) => void;
}

const SlotPlayerDropdown: React.FC<SlotPlayerDropdownProps> = ({
  ariaLabel,
  value,
  players,
  courtSlots,
  accentColor,
  onSelect,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  const selectedPlayer = players.find((p) => p.id === value);

  const getPlayerTeamInfo = (playerId: string): { team: 'A' | 'B' | null; label: string } => {
    if (courtSlots.a1 === playerId) return { team: 'A', label: 'Team A · S1' };
    if (courtSlots.a2 === playerId) return { team: 'A', label: 'Team A · S2' };
    if (courtSlots.b1 === playerId) return { team: 'B', label: 'Team B · S1' };
    if (courtSlots.b2 === playerId) return { team: 'B', label: 'Team B · S2' };
    return { team: null, label: '' };
  };

  const borderFocus =
    accentColor === 'sky'
      ? isOpen
        ? 'border-sky-400 ring-1 ring-sky-500/40'
        : 'border-[#2a2a38] hover:border-sky-500/60'
      : isOpen
      ? 'border-orange-400 ring-1 ring-orange-500/40'
      : 'border-[#2a2a38] hover:border-orange-500/60';

  return (
    <div ref={containerRef} className={`relative ${isOpen ? 'z-40' : 'z-10'}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-expanded={isOpen}
        data-value={value}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`glass-gloss w-full bg-white/[0.08] border rounded-lg px-2.5 py-2 text-xs font-bold flex items-center justify-between gap-1.5 transition-all min-h-[44px] ${borderFocus}`}
      >
        <span className={`truncate ${selectedPlayer ? 'text-white' : 'text-zinc-500'}`}>
          {selectedPlayer ? selectedPlayer.name : 'Select Player'}
        </span>
        <ChevronDown
          className={`w-4 h-4 shrink-0 transition-transform ${
            accentColor === 'sky' ? 'text-sky-400' : 'text-orange-400'
          } ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={`${ariaLabel} options`}
          className="absolute left-0 right-0 mt-1.5 z-50 rounded-xl bg-[#13131c] border border-[#2f2f42] shadow-[0_14px_40px_rgba(0,0,0,0.85)] py-1 max-h-60 overflow-y-auto animate-in fade-in duration-100"
        >
          {value && (
            <button
              type="button"
              role="option"
              aria-selected={false}
              onClick={() => {
                onSelect('');
                setIsOpen(false);
              }}
              className="w-full px-3 py-2 text-left text-[11px] font-semibold text-zinc-400 hover:bg-[#1e1e2b] hover:text-red-400 flex items-center justify-between border-b border-[#222230]"
            >
              <span>Clear slot</span>
              <X className="w-3 h-3" />
            </button>
          )}

          {players.map((p) => {
            const isCurrent = p.id === value;
            const teamInfo = getPlayerTeamInfo(p.id);
            const isTeamA = teamInfo.team === 'A';
            const isTeamB = teamInfo.team === 'B';
            const isOtherSlot = teamInfo.team !== null && !isCurrent;

            return (
              <button
                key={p.id}
                type="button"
                role="option"
                aria-selected={isCurrent}
                data-player-id={p.id}
                data-assigned-team={teamInfo.team || 'none'}
                onClick={() => {
                  onSelect(p.id);
                  setIsOpen(false);
                }}
                className={`w-full px-2.5 py-2 text-left text-xs font-bold flex items-center justify-between gap-1.5 transition-colors ${
                  isTeamA
                    ? 'bg-sky-500/15 text-sky-300 hover:bg-sky-500/25 border-l-2 border-sky-400'
                    : isTeamB
                    ? 'bg-orange-500/15 text-orange-300 hover:bg-orange-500/25 border-l-2 border-orange-400'
                    : 'text-zinc-200 hover:bg-[#1d1d2a] border-l-2 border-transparent'
                } ${isCurrent ? 'ring-1 ring-inset ring-white/20' : ''}`}
              >
                <span className="truncate flex items-center gap-1.5">
                  {isCurrent && <Check className="w-3.5 h-3.5 shrink-0 stroke-[3]" />}
                  <span>{p.name}</span>
                </span>

                {teamInfo.team && (
                  <span
                    className={`text-[9px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                      isTeamA
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40'
                        : 'bg-orange-500/25 text-orange-200 border border-orange-400/40'
                    }`}
                  >
                    {isCurrent ? 'Selected' : isOtherSlot ? `${teamInfo.label} ⇄` : teamInfo.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface MatchSetupProps {
  players: Player[];
  selectedSessionPlayerIds: string[];
  onToggleSessionPlayer: (id: string) => void;
  onSelectAllSessionPlayers: () => void;
  onClearSessionPlayers: () => void;
  courtSlots: CourtSlots;
  onUpdateCourtSlots: (updater: CourtSlots | ((prev: CourtSlots) => CourtSlots)) => void;
  matchDraft: MatchDraftState;
  onUpdateMatchDraft: (updater: MatchDraftState | ((prev: MatchDraftState) => MatchDraftState)) => void;
  onRecordMatch: (params: {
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
  }) => void;
  onOpenRoster: () => void;
  onAddPlayer?: (name: string) => boolean;
  onDeletePlayer?: (playerId: string) => boolean;
}

export const MatchSetup: React.FC<MatchSetupProps> = ({
  players,
  selectedSessionPlayerIds,
  onToggleSessionPlayer,
  onSelectAllSessionPlayers,
  onClearSessionPlayers,
  courtSlots,
  onUpdateCourtSlots,
  matchDraft,
  onUpdateMatchDraft,
  onRecordMatch,
  onOpenRoster,
  onAddPlayer,
  onDeletePlayer,
}) => {
  const activePlayers = useMemo(() => players.filter((p) => !p.archived), [players]);

  // Session players who are present
  const sessionPlayers = useMemo(
    () => activePlayers.filter((p) => selectedSessionPlayerIds.includes(p.id)),
    [activePlayers, selectedSessionPlayerIds]
  );

  // Helper to get player by id
  const getPlayer = useCallback((id?: string) => {
    if (!id) return undefined;
    return activePlayers.find((p) => p.id === id);
  }, [activePlayers]);

  // Quick name adder state
  const [showQuickAdd, setShowQuickAdd] = useState<boolean>(false);
  const [quickName, setQuickName] = useState<string>('');
  const [quickAddError, setQuickAddError] = useState<string | null>(null);
  const [quickPickTeam, setQuickPickTeam] = useState<'teamA' | 'teamB'>('teamA');
  const [victoryCelebration, setVictoryCelebration] = useState<{
    winnerTeam: 'teamA' | 'teamB';
    names: string;
  } | null>(null);
  const celebrationTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (celebrationTimerRef.current !== null) {
        window.clearTimeout(celebrationTimerRef.current);
      }
    };
  }, []);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed) {
      setQuickAddError('Please enter a name.');
      return;
    }

    if (onAddPlayer) {
      const success = onAddPlayer(trimmed);
      if (!success) {
        setQuickAddError('Player already exists.');
        return;
      }
    }

    setQuickName('');
    setQuickAddError(null);
    setShowQuickAdd(false);
  };

  // Controlled court slots & draft fields (persisted across tab switches)
  const { a1, a2, b1, b2 } = courtSlots;
  const {
    useIndividualStakes,
    baseStake,
    slot1Stake,
    slot2Stake,
    mode,
    winner,
    scoreA,
    scoreB,
    notes,
    sideBets,
  } = matchDraft;

  const setUseIndividualStakes = (val: boolean | ((prev: boolean) => boolean)) => {
    onUpdateMatchDraft((prev) => ({
      ...prev,
      useIndividualStakes: typeof val === 'function' ? val(prev.useIndividualStakes) : val,
    }));
  };
  const setBaseStake = (val: number | ((prev: number) => number)) => {
    onUpdateMatchDraft((prev) => ({
      ...prev,
      baseStake: typeof val === 'function' ? val(prev.baseStake) : val,
    }));
  };
  const setSlot1Stake = (val: number | ((prev: number) => number)) => {
    onUpdateMatchDraft((prev) => ({
      ...prev,
      slot1Stake: typeof val === 'function' ? val(prev.slot1Stake) : val,
    }));
  };
  const setSlot2Stake = (val: number | ((prev: number) => number)) => {
    onUpdateMatchDraft((prev) => ({
      ...prev,
      slot2Stake: typeof val === 'function' ? val(prev.slot2Stake) : val,
    }));
  };
  const setMode = (val: BetMode) => {
    onUpdateMatchDraft((prev) => ({ ...prev, mode: val }));
  };
  const setWinner = (val: 'teamA' | 'teamB' | null) => {
    setValidationError(null);
    onUpdateMatchDraft((prev) => ({ ...prev, winner: val }));
  };
  const setScoreA = (val: string) => {
    onUpdateMatchDraft((prev) => ({ ...prev, scoreA: val }));
  };
  const setScoreB = (val: string) => {
    onUpdateMatchDraft((prev) => ({ ...prev, scoreB: val }));
  };
  const setNotes = (val: string) => {
    onUpdateMatchDraft((prev) => ({ ...prev, notes: val }));
  };
  const setSideBets = (val: DebtRecord[] | ((prev: DebtRecord[]) => DebtRecord[])) => {
    onUpdateMatchDraft((prev) => ({
      ...prev,
      sideBets: typeof val === 'function' ? val(prev.sideBets) : val,
    }));
  };

  // Side bets form inputs
  const [showAddSideBet, setShowAddSideBet] = useState<boolean>(false);
  const [sideDebtor, setSideDebtor] = useState<string>('');
  const [sideCreditor, setSideCreditor] = useState<string>('');
  const [sideAmount, setSideAmount] = useState<number>(1);
  const [sideNote, setSideNote] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Resolved slot player names for dynamic matchup labels
  const a1Name = getPlayer(a1)?.name || 'Team A Slot 1';
  const a2Name = getPlayer(a2)?.name || 'Team A Slot 2';
  const b1Name = getPlayer(b1)?.name || 'Team B Slot 1';
  const b2Name = getPlayer(b2)?.name || 'Team B Slot 2';

  // Smart slot change: never blocks players on the other team; auto-swaps cleanly
  const handleSlotChange = (targetSlot: keyof CourtSlots, selectedPlayerId: string) => {
    setValidationError(null);
    onUpdateCourtSlots((prev) => {
      if (!selectedPlayerId) {
        return { ...prev, [targetSlot]: '' };
      }

      const keys: (keyof CourtSlots)[] = ['a1', 'a2', 'b1', 'b2'];
      const existingSlot = keys.find((k) => k !== targetSlot && prev[k] === selectedPlayerId);
      const next = { ...prev, [targetSlot]: selectedPlayerId };

      if (existingSlot) {
        next[existingSlot] = prev[targetSlot];
      }
      return next;
    });
  };

  // One-tap quick pick handler: tap any player to assign/move/toggle on the chosen team
  const handleQuickPickPlayer = (playerId: string) => {
    setValidationError(null);
    const targetKeys: [keyof CourtSlots, keyof CourtSlots] =
      quickPickTeam === 'teamA' ? ['a1', 'a2'] : ['b1', 'b2'];
    const otherKeys: [keyof CourtSlots, keyof CourtSlots] =
      quickPickTeam === 'teamA' ? ['b1', 'b2'] : ['a1', 'a2'];

    const next = { ...courtSlots };

    // 1. If player is already in target team -> remove them (toggle off)
    const inTarget = targetKeys.find((k) => next[k] === playerId);
    if (inTarget) {
      next[inTarget] = '';
      onUpdateCourtSlots(next);
      return;
    }

    // 2. Check if player is currently on the other team
    const inOther = otherKeys.find((k) => next[k] === playerId);

    // 3. Put into first empty slot of target team, or swap/replace slot 2
    const emptyTarget = targetKeys.find((k) => !next[k]);
    if (emptyTarget) {
      if (inOther) {
        next[inOther] = '';
      }
      next[emptyTarget] = playerId;
    } else {
      const replacedId = next[targetKeys[1]];
      next[targetKeys[1]] = playerId;
      if (inOther) {
        next[inOther] = replacedId;
      }
    }

    onUpdateCourtSlots(next);

    // Auto-advance target to the other team once this team is full and the other team has space
    const targetNowFull = Boolean(next[targetKeys[0]] && next[targetKeys[1]]);
    const otherHasSpace = !next[otherKeys[0]] || !next[otherKeys[1]];
    if (targetNowFull && otherHasSpace) {
      setQuickPickTeam(quickPickTeam === 'teamA' ? 'teamB' : 'teamA');
    }
  };

  const handleClearCourt = () => {
    setValidationError(null);
    onUpdateCourtSlots({ a1: '', a2: '', b1: '', b2: '' });
    setQuickPickTeam('teamA');
  };

  // Swap teams
  const handleSwapTeams = () => {
    onUpdateCourtSlots((prev) => ({
      a1: prev.b1,
      a2: prev.b2,
      b1: prev.a1,
      b2: prev.a2,
    }));
  };

  // Side bet actions
  const handleAddSideBet = () => {
    if (!sideDebtor || !sideCreditor || sideDebtor === sideCreditor) {
      setValidationError('Please select two distinct players for the side bet.');
      return;
    }
    if (sideAmount <= 0) return;

    setSideBets((prev) => [
      ...prev,
      {
        debtorId: sideDebtor,
        creditorId: sideCreditor,
        amount: sideAmount,
        reason: sideNote.trim() || undefined,
      },
    ]);

    setSideDebtor('');
    setSideCreditor('');
    setSideAmount(1);
    setSideNote('');
    setShowAddSideBet(false);
  };

  const removeSideBet = (idx: number) => {
    setSideBets((prev) => prev.filter((_, i) => i !== idx));
  };

  // Submit Current Match
  const handleSubmitMatch = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedSlots = [a1, a2, b1, b2];
    if (selectedSlots.some((id) => !id)) {
      setValidationError('Please ensure all 4 slots have players assigned.');
      return;
    }

    const uniqueCount = new Set(selectedSlots).size;
    if (uniqueCount !== 4) {
      setValidationError('All 4 slots must have distinct players. No duplicates allowed!');
      return;
    }

    if (!winner) {
      setValidationError('Please select who won (Team A Won or Team B Won) before recording.');
      return;
    }

    setValidationError(null);

    const sA = scoreA.trim() !== '' ? parseInt(scoreA, 10) : undefined;
    const sB = scoreB.trim() !== '' ? parseInt(scoreB, 10) : undefined;
    const hasCustomBets = useIndividualStakes || sideBets.length > 0;
    const winningNames =
      winner === 'teamA' ? `${a1Name} & ${a2Name}` : `${b1Name} & ${b2Name}`;

    // Trigger winning celebration confetti & victory banner
    try {
      const palette = ['#10b981', '#22c55e', '#f59e0b', '#38bdf8', '#a855f7'];
      confetti({
        particleCount: 75,
        spread: 75,
        origin: { y: 0.65 },
        colors: palette,
      });
      setTimeout(() => {
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 55,
          origin: { x: 0.1, y: 0.6 },
          colors: palette,
        });
        confetti({
          particleCount: 45,
          angle: 120,
          spread: 55,
          origin: { x: 0.9, y: 0.6 },
          colors: palette,
        });
      }, 150);
    } catch {
      // Ignore confetti errors in headless/restricted environments
    }

    if (celebrationTimerRef.current !== null) {
      window.clearTimeout(celebrationTimerRef.current);
    }
    setVictoryCelebration({ winnerTeam: winner, names: winningNames });
    celebrationTimerRef.current = window.setTimeout(() => {
      setVictoryCelebration(null);
    }, 2400);

    // Record the actual match in the global ledger
    onRecordMatch({
      teamA: { slot1PlayerId: a1, slot2PlayerId: a2 },
      teamB: { slot1PlayerId: b1, slot2PlayerId: b2 },
      winner,
      stake: baseStake,
      slot1Stake: useIndividualStakes ? slot1Stake : baseStake,
      slot2Stake: useIndividualStakes ? slot2Stake : baseStake,
      mode,
      scoreA: sA,
      scoreB: sB,
      notes: notes.trim() || undefined,
      sideBets: sideBets.length > 0 ? sideBets : undefined,
      hasCustomBets,
    });

    // Reset scores, notes, sideBets, and un-select winner; KEEP the players currently on court unchanged
    onUpdateMatchDraft((prev) => ({
      ...prev,
      winner: null,
      scoreA: '',
      scoreB: '',
      notes: '',
      sideBets: [],
    }));
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* Winning Celebration Animation Overlay */}
      {victoryCelebration && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px] animate-in fade-in duration-150"
        >
          <div className="relative animate-victory-pop bg-gradient-to-br from-emerald-950/95 via-[#0f1f18] to-[#12121a] border-2 border-emerald-400 rounded-3xl px-7 py-6 shadow-[0_0_55px_rgba(16,185,129,0.55)] text-center max-w-sm w-full">
            <div className="absolute -inset-2 rounded-3xl bg-emerald-500/20 blur-xl -z-10 animate-pulse" />
            <div className="w-16 h-16 mx-auto mb-3 rounded-2xl bg-gradient-to-br from-emerald-400 to-green-600 flex items-center justify-center shadow-[0_0_25px_rgba(16,185,129,0.7)] animate-trophy-bounce">
              <Trophy className="w-9 h-9 text-white stroke-[2.5]" />
            </div>
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-[10px] font-black uppercase tracking-widest mb-1.5">
              <Sparkles className="w-3 h-3" />
              <span>Match Victory</span>
              <Sparkles className="w-3 h-3" />
            </div>
            <h2 className="text-2xl font-black text-white tracking-tight">
              {victoryCelebration.winnerTeam === 'teamA' ? 'Team A Won! 🏆' : 'Team B Won! 🏆'}
            </h2>
            <p className="text-sm font-extrabold text-emerald-300 mt-1">
              {victoryCelebration.names}
            </p>
            <p className="text-[11px] text-zinc-300 mt-2">
              Gatorade ledger updated! 🍾⚡
            </p>
          </div>
        </div>
      )}
      {/* 1. Session Attendance Bar with Name Adder */}
      <div className="glass-panel border border-white/15 rounded-2xl p-3.5 mb-4 shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-orange-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Session Attendance ({sessionPlayers.length} Present)
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            {onAddPlayer && !showQuickAdd && (
              <button
                type="button"
                onClick={() => {
                  setQuickAddError(null);
                  setShowQuickAdd(true);
                }}
                className="glass-gloss flex items-center gap-1 text-orange-300 hover:text-white font-extrabold bg-white/[0.08] hover:bg-orange-500/30 px-2.5 py-1 rounded-lg border border-orange-400/40 transition-all active:scale-95 shadow-sm"
                title="Add a new player to roster and attendance"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Add Name</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSelectAllSessionPlayers}
              className="text-orange-400 hover:underline font-bold"
            >
              All ({activePlayers.length})
            </button>
            <span className="text-zinc-600">|</span>
            <button
              type="button"
              onClick={onClearSessionPlayers}
              className="text-zinc-400 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Inline Quick Add Form */}
        {showQuickAdd && (
          <form onSubmit={handleQuickAddSubmit} className="mb-3 p-2.5 rounded-xl glass-subpanel border border-orange-400/40 animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={quickName}
                onChange={(e) => {
                  setQuickName(e.target.value);
                  setQuickAddError(null);
                }}
                placeholder="Enter player name (e.g. Ramesh)..."
                className="flex-1 bg-black/50 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500 min-h-[38px]"
              />
              <button
                type="submit"
                className="glass-gloss px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-500/90 to-amber-500/90 hover:brightness-110 text-white font-extrabold text-xs shadow-md transition-all active:scale-95 min-h-[38px]"
              >
                Add &amp; Check In
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowQuickAdd(false);
                  setQuickName('');
                  setQuickAddError(null);
                }}
                className="glass-gloss px-2.5 py-1.5 rounded-xl bg-white/[0.08] text-zinc-300 hover:text-white text-xs min-h-[38px] transition-colors"
              >
                Cancel
              </button>
            </div>
            {quickAddError && (
              <p className="text-[11px] text-red-400 mt-1.5 font-medium pl-1">
                {quickAddError}
              </p>
            )}
          </form>
        )}

        {/* Player Chips with Delete Button */}
        <div className="flex flex-wrap gap-2">
          {activePlayers.map((p) => {
            const isSelected = selectedSessionPlayerIds.includes(p.id);
            return (
              <div
                key={p.id}
                className={`glass-gloss group relative inline-flex items-center rounded-xl transition-all shadow-sm ${
                  isSelected
                    ? 'bg-gradient-to-r from-orange-500/90 to-amber-500/90 text-white font-black shadow-orange-glow border border-orange-300/40'
                    : 'bg-white/[0.07] text-zinc-200 border border-white/15 hover:bg-white/[0.12] hover:text-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleSessionPlayer(p.id)}
                  className="px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 min-h-[36px]"
                  title={isSelected ? `Checked in: Click to check out ${p.name}` : `Click to check in ${p.name}`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  <span>{p.name}</span>
                </button>

                {onDeletePlayer && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePlayer(p.id);
                    }}
                    className={`pr-2.5 pl-1 py-1 text-xs opacity-70 hover:opacity-100 transition-all flex items-center justify-center ${
                      isSelected
                        ? 'text-white/80 hover:text-white hover:bg-black/20 rounded-r-xl min-h-[36px]'
                        : 'text-zinc-500 hover:text-red-400 hover:bg-red-950/30 rounded-r-xl min-h-[36px]'
                    }`}
                    title={`Delete / remove ${p.name} from attendance`}
                    aria-label={`Delete ${p.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {validationError && (
        <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-medium flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-red-400" />
          <span>{validationError}</span>
        </div>
      )}

      {/* 2. CURRENT MATCH FORM ON COURT */}
      <form onSubmit={handleSubmitMatch} className="space-y-4">
        {/* Match Header Indicator */}
        <div className="flex items-center justify-between px-1 gap-2 flex-wrap">
          <span className="text-sm font-extrabold text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-orange-400" />
            <span>Currently on Court</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClearCourt}
              className="glass-gloss text-[11px] font-bold text-zinc-200 hover:text-red-300 flex items-center gap-1 bg-white/[0.08] hover:bg-red-500/20 px-2.5 py-1 rounded-lg border border-white/15 transition-all active:scale-95"
              title="Clear all 4 court slots to pick fresh teams"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
            <button
              type="button"
              onClick={handleSwapTeams}
              className="glass-gloss text-[11px] font-bold text-zinc-200 hover:text-orange-300 flex items-center gap-1 bg-white/[0.08] hover:bg-orange-500/20 px-2.5 py-1 rounded-lg border border-white/15 transition-all active:scale-95"
              title="Swap Team A and Team B sides"
            >
              <ArrowRightLeft className="w-3 h-3" />
              <span>Swap Sides</span>
            </button>
            <span className="text-[10px] text-zinc-300 font-mono glass-subpanel px-2 py-0.5 rounded border border-white/15">
              {mode === 'strict_slots' ? 'Strict Slots' : 'Pool Mode'}
            </span>
          </div>
        </div>

        {/* Badminton Court Visualizer Container */}
        <div className="glass-panel border border-white/15 rounded-2xl p-4 shadow-2xl relative court-pattern space-y-3">
          {/* Court center line */}
          <div className="relative">
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-[#2a2a38] pointer-events-none" />

            <div className="grid grid-cols-2 gap-3 relative z-20">
              {/* TEAM A (Sky Blue Theme, Green when Winner Selected) */}
              <div className={`p-3.5 rounded-xl border transition-all ${
                winner === 'teamA' 
                  ? 'bg-[#0c2419] border-emerald-500 shadow-[0_0_25px_rgba(16,185,129,0.3)]' 
                  : 'bg-[#0d0d12] border-[#22222e]'
              }`}>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-sky-400 flex items-center gap-1">
                    🏸 Team A
                  </span>
                  {winner === 'teamA' && (
                    <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500 text-black">
                      WINNER
                    </span>
                  )}
                </div>

                {/* Slot 1 */}
                <div className="mb-2.5">
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1 flex items-center justify-between">
                    <span>Slot 1</span>
                    {mode === 'strict_slots' && (
                      <span className="text-[10px] text-sky-400 font-mono truncate ml-1 max-w-[140px]" title={`vs ${b1Name}`}>
                        vs {b1Name} ({useIndividualStakes ? slot1Stake : baseStake} 🍾)
                      </span>
                    )}
                  </label>
                  <SlotPlayerDropdown
                    ariaLabel="Team A Slot 1 Player"
                    value={a1}
                    players={activePlayers}
                    courtSlots={courtSlots}
                    accentColor="sky"
                    onSelect={(playerId) => handleSlotChange('a1', playerId)}
                  />
                </div>

                {/* Slot 2 */}
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1 flex items-center justify-between">
                    <span>Slot 2</span>
                    {mode === 'strict_slots' && (
                      <span className="text-[10px] text-sky-400 font-mono truncate ml-1 max-w-[140px]" title={`vs ${b2Name}`}>
                        vs {b2Name} ({useIndividualStakes ? slot2Stake : baseStake} 🍾)
                      </span>
                    )}
                  </label>
                  <SlotPlayerDropdown
                    ariaLabel="Team A Slot 2 Player"
                    value={a2}
                    players={activePlayers}
                    courtSlots={courtSlots}
                    accentColor="sky"
                    onSelect={(playerId) => handleSlotChange('a2', playerId)}
                  />
                </div>
              </div>

              {/* TEAM B (Sunset Orange Theme, Green when Winner Selected) */}
              <div className={`p-3.5 rounded-xl border transition-all ${
                winner === 'teamB' 
                  ? 'bg-[#0c2419] border-emerald-500 shadow-[0_0_25px_rgba(16,185,129,0.3)]' 
                  : 'bg-[#0d0d12] border-[#22222e]'
              }`}>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1">
                    🏸 Team B
                  </span>
                  {winner === 'teamB' && (
                    <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500 text-black">
                      WINNER
                    </span>
                  )}
                </div>

                {/* Slot 1 */}
                <div className="mb-2.5">
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1 flex items-center justify-between">
                    <span>Slot 1</span>
                    {mode === 'strict_slots' && (
                      <span className="text-[10px] text-orange-400 font-mono truncate ml-1 max-w-[140px]" title={`vs ${a1Name}`}>
                        vs {a1Name} ({useIndividualStakes ? slot1Stake : baseStake} 🍾)
                      </span>
                    )}
                  </label>
                  <SlotPlayerDropdown
                    ariaLabel="Team B Slot 1 Player"
                    value={b1}
                    players={activePlayers}
                    courtSlots={courtSlots}
                    accentColor="orange"
                    onSelect={(playerId) => handleSlotChange('b1', playerId)}
                  />
                </div>

                {/* Slot 2 */}
                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1 flex items-center justify-between">
                    <span>Slot 2</span>
                    {mode === 'strict_slots' && (
                      <span className="text-[10px] text-orange-400 font-mono truncate ml-1 max-w-[140px]" title={`vs ${a2Name}`}>
                        vs {a2Name} ({useIndividualStakes ? slot2Stake : baseStake} 🍾)
                      </span>
                    )}
                  </label>
                  <SlotPlayerDropdown
                    ariaLabel="Team B Slot 2 Player"
                    value={b2}
                    players={activePlayers}
                    courtSlots={courtSlots}
                    accentColor="orange"
                    onSelect={(playerId) => handleSlotChange('b2', playerId)}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* One-Tap Quick Pick Teams Bar */}
          <div className="pt-3 border-t border-[#22222e] relative z-10">
            <div className="flex items-center justify-between flex-wrap gap-2 mb-2">
              <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                Quick Pick Players
              </span>
              <div className="flex items-center gap-1 glass-subpanel p-0.5 rounded-lg border border-white/15">
                <button
                  type="button"
                  onClick={() => setQuickPickTeam('teamA')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition-all ${
                    quickPickTeam === 'teamA'
                      ? 'glass-gloss bg-gradient-to-r from-cyan-500/90 to-sky-600/90 text-white shadow-sm'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Tap for Team A ({[a1, a2].filter(Boolean).length}/2)
                </button>
                <button
                  type="button"
                  onClick={() => setQuickPickTeam('teamB')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-extrabold transition-all ${
                    quickPickTeam === 'teamB'
                      ? 'glass-gloss bg-gradient-to-r from-orange-500/90 to-amber-500/90 text-white shadow-sm'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  Tap for Team B ({[b1, b2].filter(Boolean).length}/2)
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {activePlayers.map((p) => {
                const slotBadge =
                  a1 === p.id ? 'A1' : a2 === p.id ? 'A2' : b1 === p.id ? 'B1' : b2 === p.id ? 'B2' : null;
                const isTeamA = slotBadge === 'A1' || slotBadge === 'A2';
                const isTeamB = slotBadge === 'B1' || slotBadge === 'B2';

                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-label={`Quick pick ${p.name}`}
                    onClick={() => handleQuickPickPlayer(p.id)}
                    className={`glass-gloss px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all active:scale-95 flex items-center gap-1.5 ${
                      isTeamA
                        ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                        : isTeamB
                        ? 'bg-orange-500/25 border-orange-400/70 text-orange-100'
                        : 'bg-white/[0.07] border-white/15 text-zinc-200 hover:bg-white/[0.14] hover:text-white'
                    }`}
                  >
                    <span>{p.name}</span>
                    {slotBadge && (
                      <span
                        className={`text-[9px] font-black px-1 py-0.2 rounded ${
                          isTeamA ? 'bg-sky-400 text-black' : 'bg-orange-400 text-black'
                        }`}
                      >
                        {slotBadge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Stakes Configuration Card */}
        <div className="glass-panel border border-white/15 rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Wine className="w-4 h-4 text-orange-400" />
              <span>Gatorade Stakes</span>
            </div>

            {/* Segmented button toggle for Unified Stake vs Custom Bets */}
            <div className="flex items-center gap-1 glass-subpanel p-1 rounded-xl border border-white/15">
              <button
                type="button"
                onClick={() => setUseIndividualStakes(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[34px] ${
                  !useIndividualStakes
                    ? 'glass-gloss bg-gradient-to-r from-orange-500/90 to-amber-500/90 text-white shadow-orange-glow font-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Unified Stake
              </button>
              <button
                type="button"
                onClick={() => setUseIndividualStakes(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[34px] flex items-center gap-1 ${
                  useIndividualStakes
                    ? 'glass-gloss bg-gradient-to-r from-purple-600/90 via-indigo-600/90 to-cyan-500/90 text-white shadow-purple-glow font-black'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                <span>Custom Bets</span>
              </button>
            </div>
          </div>

          {!useIndividualStakes ? (
            <div className="flex items-center justify-between glass-subpanel p-2.5 rounded-lg border border-white/10">
              <span className="text-xs text-zinc-200">Base Stake / Matchup</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBaseStake((prev) => Math.max(1, prev - 1))}
                  className="glass-gloss w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px] transition-all"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center font-black text-sm text-orange-400">
                  {baseStake} 🍾
                </span>
                <button
                  type="button"
                  onClick={() => setBaseStake((prev) => Math.min(10, prev + 1))}
                  className="glass-gloss w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px] transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between glass-subpanel p-2.5 rounded-lg border border-white/10">
                <div className="text-xs text-zinc-300 flex items-center gap-1.5 flex-wrap">
                  <span className="font-extrabold text-sky-400">Slot 1:</span>
                  <span className="text-white font-bold">{a1Name}</span>
                  <span className="text-zinc-500 text-[11px] font-semibold">vs</span>
                  <span className="text-white font-bold">{b1Name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSlot1Stake((prev) => Math.max(1, prev - 1))}
                    className="glass-gloss w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px]"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-black text-sm text-sky-400">
                    {slot1Stake} 🍾
                  </span>
                  <button
                    type="button"
                    onClick={() => setSlot1Stake((prev) => Math.min(10, prev + 1))}
                    className="glass-gloss w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between glass-subpanel p-2.5 rounded-lg border border-white/10">
                <div className="text-xs text-zinc-300 flex items-center gap-1.5 flex-wrap">
                  <span className="font-extrabold text-orange-400">Slot 2:</span>
                  <span className="text-white font-bold">{a2Name}</span>
                  <span className="text-zinc-500 text-[11px] font-semibold">vs</span>
                  <span className="text-white font-bold">{b2Name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSlot2Stake((prev) => Math.max(1, prev - 1))}
                    className="glass-gloss w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px]"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-black text-sm text-orange-400">
                    {slot2Stake} 🍾
                  </span>
                  <button
                    type="button"
                    onClick={() => setSlot2Stake((prev) => Math.min(10, prev + 1))}
                    className="glass-gloss w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px]"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bet Mode Selector */}
          <div className="pt-2 border-t border-white/10">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-zinc-200 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-orange-400" />
                Betting Mode
              </span>
              <span className="text-[10px] text-zinc-400 font-mono">
                {mode === 'strict_slots' ? 'Strict Slot-to-Slot' : 'Pool Mode'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 glass-subpanel p-1 rounded-lg border border-white/15">
              <button
                type="button"
                onClick={() => setMode('strict_slots')}
                className={`py-2 px-2 rounded-md text-[11px] font-bold transition-all min-h-[40px] flex items-center justify-center ${
                  mode === 'strict_slots'
                    ? 'glass-gloss bg-gradient-to-r from-orange-500/90 to-amber-500/90 text-white shadow-sm font-extrabold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Strict Slot-to-Slot
              </button>
              <button
                type="button"
                onClick={() => setMode('pool')}
                className={`py-2 px-2 rounded-md text-[11px] font-bold transition-all min-h-[40px] flex items-center justify-center ${
                  mode === 'pool'
                    ? 'glass-gloss bg-gradient-to-r from-orange-500/90 to-amber-500/90 text-white shadow-sm font-extrabold'
                    : 'text-zinc-300 hover:text-white'
                }`}
              >
                Pool Mode
              </button>
            </div>
          </div>

          {/* Side Bets / Extra Bets */}
          <div className="pt-2 border-t border-[#22222e]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-zinc-300">
                Extra Side Bets ({sideBets.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAddSideBet((prev) => !prev)}
                className="text-[11px] text-orange-400 hover:underline font-bold"
              >
                {showAddSideBet ? 'Cancel' : '+ Add Side Bet'}
              </button>
            </div>

            {sideBets.length > 0 && (
              <div className="space-y-1.5 mb-2">
                {sideBets.map((sb, idx) => {
                  const dName = getPlayer(sb.debtorId)?.name || sb.debtorId;
                  const cName = getPlayer(sb.creditorId)?.name || sb.creditorId;
                  return (
                    <div
                      key={idx}
                      className="flex items-center justify-between text-xs bg-[#0d0d12] p-2 rounded-lg border border-[#22222e]"
                    >
                      <span className="text-zinc-200">
                        <strong>{dName}</strong> owes <strong>{cName}</strong>: {sb.amount} 🍾
                        {sb.reason && <span className="text-zinc-400 ml-1">({sb.reason})</span>}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeSideBet(idx)}
                        className="text-red-400 hover:text-red-300 font-bold px-1.5"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {showAddSideBet && (
              <div className="p-3 rounded-lg bg-[#0d0d12] border border-[#2a2a38] space-y-2 mt-2">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-zinc-400 mb-1">Debtor (Owes)</label>
                    <select
                      value={sideDebtor}
                      onChange={(e) => setSideDebtor(e.target.value)}
                      className="w-full bg-[#181822] border border-[#2e2e40] rounded-lg p-1.5 text-xs text-white"
                    >
                      <option value="">Select Debtor</option>
                      {activePlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-zinc-400 mb-1">Creditor (Receives)</label>
                    <select
                      value={sideCreditor}
                      onChange={(e) => setSideCreditor(e.target.value)}
                      className="w-full bg-[#181822] border border-[#2e2e40] rounded-lg p-1.5 text-xs text-white"
                    >
                      <option value="">Select Creditor</option>
                      {activePlayers.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-2 items-center">
                  <div className="w-24">
                    <label className="block text-[10px] text-zinc-400 mb-1">Amount 🍾</label>
                    <input
                      type="number"
                      min="1"
                      value={sideAmount}
                      onChange={(e) => setSideAmount(parseInt(e.target.value, 10) || 1)}
                      className="w-full bg-[#181822] border border-[#2e2e40] rounded-lg p-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="block text-[10px] text-zinc-400 mb-1">Reason (Optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Smashed into net bet"
                      value={sideNote}
                      onChange={(e) => setSideNote(e.target.value)}
                      className="w-full bg-[#181822] border border-[#2e2e40] rounded-lg p-1.5 text-xs text-white"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddSideBet}
                  className="w-full py-2 rounded-lg bg-[#252534] hover:bg-[#303042] border border-[#3b3b50] text-xs font-bold text-white min-h-[44px]"
                >
                  Save Side Bet
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional Score & Notes */}
        <div className="glass-panel border border-white/15 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-zinc-300 mb-1">Score (Team A)</label>
              <input
                type="number"
                min="0"
                max="99"
                value={scoreA}
                onChange={(e) => setScoreA(e.target.value)}
                placeholder="21"
                className="w-full glass-subpanel border border-white/15 rounded-lg px-3 py-2 text-xs font-bold text-white text-center focus:outline-none focus:border-sky-500 min-h-[44px]"
              />
            </div>
            <span className="text-zinc-500 font-bold mt-4">:</span>
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-zinc-300 mb-1">Score (Team B)</label>
              <input
                type="number"
                min="0"
                max="99"
                value={scoreB}
                onChange={(e) => setScoreB(e.target.value)}
                placeholder="18"
                className="w-full glass-subpanel border border-white/15 rounded-lg px-3 py-2 text-xs font-bold text-white text-center focus:outline-none focus:border-orange-500 min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Match notes (e.g. Final decider smash point)"
              className="w-full glass-subpanel border border-white/15 rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-zinc-400 min-h-[44px]"
            />
          </div>
        </div>

        {/* Winner Selector Buttons */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="block text-xs font-bold text-zinc-200 uppercase tracking-wider">
              Select Winning Team
            </label>
            {!winner && (
              <span className="text-[11px] font-semibold text-zinc-300">
                Tap Team A or Team B
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setWinner(winner === 'teamA' ? null : 'teamA')}
              className={`glass-gloss py-3.5 px-4 rounded-xl border text-sm font-extrabold flex items-center justify-center gap-2 transition-all min-h-[50px] active:scale-95 ${
                winner === 'teamA'
                  ? 'bg-gradient-to-r from-emerald-500/90 via-green-500/90 to-teal-500/90 text-white border-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.5)] font-black'
                  : 'bg-white/[0.08] border-white/20 text-zinc-200 hover:bg-white/[0.14] hover:border-emerald-400/50 hover:text-white'
              }`}
            >
              <Trophy className={`w-5 h-5 stroke-[2.5] ${winner === 'teamA' ? 'text-white' : 'text-emerald-400/80'}`} />
              <span>Team A Won 🏆</span>
            </button>

            <button
              type="button"
              onClick={() => setWinner(winner === 'teamB' ? null : 'teamB')}
              className={`glass-gloss py-3.5 px-4 rounded-xl border text-sm font-extrabold flex items-center justify-center gap-2 transition-all min-h-[50px] active:scale-95 ${
                winner === 'teamB'
                  ? 'bg-gradient-to-r from-emerald-500/90 via-green-500/90 to-teal-500/90 text-white border-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.5)] font-black'
                  : 'bg-white/[0.08] border-white/20 text-zinc-200 hover:bg-white/[0.14] hover:border-emerald-400/50 hover:text-white'
              }`}
            >
              <Trophy className={`w-5 h-5 stroke-[2.5] ${winner === 'teamB' ? 'text-white' : 'text-emerald-400/80'}`} />
              <span>Team B Won 🏆</span>
            </button>
          </div>
        </div>

        {validationError && (
          <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-medium flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0 text-red-400" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Submit Match Button */}
        <button
          type="submit"
          className="glass-gloss w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-orange-500/90 via-amber-500/90 to-rose-500/90 text-white font-black text-sm uppercase tracking-wider border border-orange-300/40 shadow-orange-glow hover:shadow-[0_0_35px_rgba(249,115,22,0.65)] hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2.5 min-h-[54px]"
        >
          <Zap className="w-5 h-5 stroke-[3] text-yellow-300" />
          <span>TAP TO RECORD MATCH</span>
        </button>

        {/* Helper link to roster management */}
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={onOpenRoster}
            className="text-xs text-zinc-400 hover:text-orange-400 transition-colors underline"
          >
            Manage Player Roster ({activePlayers.length} total active players)
          </button>
        </div>
      </form>
    </div>
  );
};

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Player, BetMode, DebtRecord, TournamentSeries } from '../types';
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
  RotateCw,
  Crown,
  Shuffle
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { createTournamentSeries, advanceTournamentSeries } from '../utils/engine';

interface MatchSetupProps {
  players: Player[];
  selectedSessionPlayerIds: string[];
  onToggleSessionPlayer: (id: string) => void;
  onSelectAllSessionPlayers: () => void;
  onClearSessionPlayers: () => void;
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
  }) => void;
  onOpenRoster: () => void;
}

export const MatchSetup: React.FC<MatchSetupProps> = ({
  players,
  selectedSessionPlayerIds,
  onToggleSessionPlayer,
  onSelectAllSessionPlayers,
  onClearSessionPlayers,
  onRecordMatch,
  onOpenRoster,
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

  // Tournament Series state
  const [seriesNumber, setSeriesNumber] = useState<number>(1);
  const [series, setSeries] = useState<TournamentSeries | null>(null);

  // Mode: Random Shuffled vs Custom Selected Teams
  const [teamMode, setTeamMode] = useState<'random' | 'custom'>('random');

  // Custom team slot state
  const [customTeamA, setCustomTeamA] = useState<[string, string]>(['', '']);
  const [customTeamB, setCustomTeamB] = useState<[string, string]>(['', '']);
  const [customTeamC, setCustomTeamC] = useState<[string, string]>(['', '']);
  const [customTeamD, setCustomTeamD] = useState<[string, string]>(['', '']);
  const [customOddD, setCustomOddD] = useState<string>('');

  // Currently focused match in the series (1, 2, or 3)
  const [focusedMatchIndex, setFocusedMatchIndex] = useState<number>(1);

  // Active court inputs for the currently focused match
  const [a1, setA1] = useState<string>('');
  const [a2, setA2] = useState<string>('');
  const [b1, setB1] = useState<string>('');
  const [b2, setB2] = useState<string>('');

  // Stakes configuration
  const [useIndividualStakes, setUseIndividualStakes] = useState<boolean>(false);
  const [baseStake, setBaseStake] = useState<number>(1);
  const [slot1Stake, setSlot1Stake] = useState<number>(1);
  const [slot2Stake, setSlot2Stake] = useState<number>(1);

  // Side bets
  const [sideBets, setSideBets] = useState<DebtRecord[]>([]);
  const [showAddSideBet, setShowAddSideBet] = useState<boolean>(false);
  const [sideDebtor, setSideDebtor] = useState<string>('');
  const [sideCreditor, setSideCreditor] = useState<string>('');
  const [sideAmount, setSideAmount] = useState<number>(1);
  const [sideNote, setSideNote] = useState<string>('');

  const [mode, setMode] = useState<BetMode>('strict_slots');
  const [winner, setWinner] = useState<'teamA' | 'teamB'>('teamA');
  const [scoreA, setScoreA] = useState<string>('');
  const [scoreB, setScoreB] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // For 7-player odd rule: chosen loser from Match 1 to pair with odd player in Match 2
  const [chosenLoserId, setChosenLoserId] = useState<string>('');

  // Active player pool for session
  const availablePool = useMemo(
    () => (sessionPlayers.length >= 4 ? sessionPlayers : activePlayers),
    [sessionPlayers, activePlayers]
  );

  // Initialize or re-shuffle Tournament Series
  const startNewSeries = useCallback((customPool?: Player[]) => {
    const pool = customPool || (sessionPlayers.length >= 4 ? sessionPlayers : activePlayers);
    if (pool.length < 4) {
      setValidationError('Need at least 4 active players to start a tournament series.');
      return;
    }

    const newSeries = createTournamentSeries(pool.map((p) => p.id), seriesNumber);
    if (newSeries) {
      setSeries(newSeries);
      setFocusedMatchIndex(1);

      // Sync custom team slots from newly generated series
      if (newSeries.teamsDistributed.teamA) setCustomTeamA(newSeries.teamsDistributed.teamA);
      if (newSeries.teamsDistributed.teamB) setCustomTeamB(newSeries.teamsDistributed.teamB);
      if (newSeries.teamsDistributed.teamC) setCustomTeamC(newSeries.teamsDistributed.teamC);
      if (newSeries.teamsDistributed.teamD) setCustomTeamD(newSeries.teamsDistributed.teamD);
      if (newSeries.teamsDistributed.singlePlayerD) setCustomOddD(newSeries.teamsDistributed.singlePlayerD);

      // Load Match 1 into court slots
      const m1 = newSeries.matches[0];
      setA1(m1.teamA.slot1PlayerId);
      setA2(m1.teamA.slot2PlayerId);
      setB1(m1.teamB.slot1PlayerId);
      setB2(m1.teamB.slot2PlayerId);
      setWinner('teamA');
      setScoreA('');
      setScoreB('');
      setNotes('');
      setSideBets([]);
      setChosenLoserId('');
      setValidationError(null);
    }
  }, [sessionPlayers, activePlayers, seriesNumber]);

  // Update a team slot manually in Custom Teams mode
  const handleUpdateCustomSlot = (
    teamKey: 'teamA' | 'teamB' | 'teamC' | 'teamD' | 'oddD',
    slotIndex: 0 | 1,
    newPlayerId: string
  ) => {
    let nextA: [string, string] = [...customTeamA];
    let nextB: [string, string] = [...customTeamB];
    let nextC: [string, string] = [...customTeamC];
    let nextD: [string, string] = [...customTeamD];
    let nextOdd = customOddD;

    if (teamKey === 'teamA') {
      nextA[slotIndex] = newPlayerId;
      setCustomTeamA(nextA);
    } else if (teamKey === 'teamB') {
      nextB[slotIndex] = newPlayerId;
      setCustomTeamB(nextB);
    } else if (teamKey === 'teamC') {
      nextC[slotIndex] = newPlayerId;
      setCustomTeamC(nextC);
    } else if (teamKey === 'teamD') {
      nextD[slotIndex] = newPlayerId;
      setCustomTeamD(nextD);
    } else if (teamKey === 'oddD') {
      nextOdd = newPlayerId;
      setCustomOddD(nextOdd);
    }

    if (!series) return;

    // Build updated matches for the tournament format
    const updatedMatches = series.matches.map((m, idx) => {
      if (idx === 0) {
        // Match 1 is Team A vs Team B
        return {
          ...m,
          teamA: { slot1PlayerId: nextA[0], slot2PlayerId: nextA[1] },
          teamB: { slot1PlayerId: nextB[0], slot2PlayerId: nextB[1] },
        };
      }
      if (idx === 1) {
        // Match 2
        if (series.format === '6_players_semi_final') {
          return {
            ...m,
            teamB: { slot1PlayerId: nextC[0], slot2PlayerId: nextC[1] },
          };
        }
        if (series.format === '7_players_odd_series') {
          return {
            ...m,
            teamA: { slot1PlayerId: nextC[0], slot2PlayerId: nextC[1] },
            teamB: { slot1PlayerId: nextOdd, slot2PlayerId: m.teamB.slot2PlayerId },
          };
        }
        if (series.format === '8_players_bracket') {
          return {
            ...m,
            teamA: { slot1PlayerId: nextC[0], slot2PlayerId: nextC[1] },
            teamB: { slot1PlayerId: nextD[0], slot2PlayerId: nextD[1] },
          };
        }
      }
      return m;
    });

    const updatedSeries: TournamentSeries = {
      ...series,
      teamsDistributed: {
        teamA: nextA,
        teamB: nextB,
        teamC: series.teamsDistributed.teamC ? nextC : undefined,
        teamD: series.teamsDistributed.teamD ? nextD : undefined,
        singlePlayerD: series.teamsDistributed.singlePlayerD ? nextOdd : undefined,
      },
      matches: updatedMatches,
    };

    setSeries(updatedSeries);

    // Sync court inputs if focused match 1
    if (focusedMatchIndex === 1) {
      setA1(nextA[0]);
      setA2(nextA[1]);
      setB1(nextB[0]);
      setB2(nextB[1]);
    } else if (focusedMatchIndex === 2 && updatedMatches[1]) {
      setA1(updatedMatches[1].teamA.slot1PlayerId);
      setA2(updatedMatches[1].teamA.slot2PlayerId);
      setB1(updatedMatches[1].teamB.slot1PlayerId);
      setB2(updatedMatches[1].teamB.slot2PlayerId);
    }
  };

  // Helper to check if a player is already assigned in another custom team slot
  const isPlayerSelectedElsewhere = (playerId: string, currentTeam: string, currentSlot: number) => {
    if (!playerId) return false;
    if (currentTeam !== 'teamA' && (customTeamA[0] === playerId || customTeamA[1] === playerId)) return true;
    if (currentTeam === 'teamA' && customTeamA[1 - currentSlot] === playerId) return true;

    if (currentTeam !== 'teamB' && (customTeamB[0] === playerId || customTeamB[1] === playerId)) return true;
    if (currentTeam === 'teamB' && customTeamB[1 - currentSlot] === playerId) return true;

    if (series?.teamsDistributed.teamC) {
      if (currentTeam !== 'teamC' && (customTeamC[0] === playerId || customTeamC[1] === playerId)) return true;
      if (currentTeam === 'teamC' && customTeamC[1 - currentSlot] === playerId) return true;
    }

    if (series?.teamsDistributed.singlePlayerD) {
      if (currentTeam !== 'oddD' && customOddD === playerId) return true;
    }

    if (series?.teamsDistributed.teamD) {
      if (currentTeam !== 'teamD' && (customTeamD[0] === playerId || customTeamD[1] === playerId)) return true;
      if (currentTeam === 'teamD' && customTeamD[1 - currentSlot] === playerId) return true;
    }

    return false;
  };

  // Initial load if none
  useEffect(() => {
    if (!series && activePlayers.length >= 4) {
      startNewSeries();
    }
  }, [series, activePlayers.length, startNewSeries]);

  // When focused match changes, update court inputs
  const switchFocusedMatch = (idx: number) => {
    if (!series) return;
    const match = series.matches.find((m) => m.matchIndex === idx);
    if (!match) return;

    setFocusedMatchIndex(idx);
    setA1(match.teamA.slot1PlayerId);
    setA2(match.teamA.slot2PlayerId);
    setB1(match.teamB.slot1PlayerId);
    setB2(match.teamB.slot2PlayerId);
    setWinner(match.winner || 'teamA');
    setScoreA(match.scoreA !== undefined ? String(match.scoreA) : '');
    setScoreB(match.scoreB !== undefined ? String(match.scoreB) : '');
    setValidationError(null);
  };

  // Helper for 7-player loser selection
  const match1 = series?.matches[0];
  const m1Losers = useMemo(() => {
    if (!match1 || !match1.isCompleted || !match1.winner) return [];
    if (match1.winner === 'teamA') {
      return [match1.teamB.slot1PlayerId, match1.teamB.slot2PlayerId];
    }
    return [match1.teamA.slot1PlayerId, match1.teamA.slot2PlayerId];
  }, [match1]);

  // If Match 1 finishes and chosenLoserId is not set, set default
  useEffect(() => {
    if (m1Losers.length > 0 && !chosenLoserId) {
      setChosenLoserId(m1Losers[0]);
    }
  }, [m1Losers, chosenLoserId]);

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
        reason: sideNote.trim() || 'Raised Side Bet',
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

  // Submit Current Tournament Match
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

    setValidationError(null);

    const sA = scoreA.trim() !== '' ? parseInt(scoreA, 10) : undefined;
    const sB = scoreB.trim() !== '' ? parseInt(scoreB, 10) : undefined;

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
    });

    // Advance tournament series
    if (series) {
      const advanced = advanceTournamentSeries(series, winner, sA, sB, chosenLoserId);
      setSeries(advanced);

      // Check if series completed
      if (advanced.isCompleted) {
        try {
          confetti({
            particleCount: 150,
            spread: 90,
            origin: { y: 0.6 },
            colors: ['#a3e635', '#fb923c', '#ffd700', '#ffffff'],
          });
        } catch {
          // ignore
        }
      } else {
        // Move focus to next match
        const nextIdx = advanced.currentMatchIndex;
        setFocusedMatchIndex(nextIdx);
        const nextMatch = advanced.matches.find((m) => m.matchIndex === nextIdx);
        if (nextMatch) {
          setA1(nextMatch.teamA.slot1PlayerId);
          setA2(nextMatch.teamA.slot2PlayerId);
          setB1(nextMatch.teamB.slot1PlayerId);
          setB2(nextMatch.teamB.slot2PlayerId);
          setWinner('teamA');
          setScoreA('');
          setScoreB('');
          setSideBets([]);
        }
      }
    }
  };

  const a1Player = getPlayer(a1);
  const a2Player = getPlayer(a2);
  const b1Player = getPlayer(b1);
  const b2Player = getPlayer(b2);

  const currentMatch = series?.matches.find((m) => m.matchIndex === focusedMatchIndex);

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* 1. Attendance Selector */}
      <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-3.5 mb-4 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gator-lime" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Session Attendance ({sessionPlayers.length} Present)
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={onSelectAllSessionPlayers}
              className="text-gator-lime hover:underline font-bold"
            >
              All ({activePlayers.length})
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={onClearSessionPlayers}
              className="text-slate-400 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {activePlayers.map((p) => {
            const isSelected = selectedSessionPlayerIds.includes(p.id);
            const isManju = p.name.toLowerCase() === 'manju';
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onToggleSessionPlayer(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 min-h-[36px] ${
                  isSelected
                    ? 'bg-gator-lime text-black font-extrabold shadow-sm'
                    : 'bg-[#0b1410] text-slate-400 border border-court-750 hover:border-court-600'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                <span>{p.name}</span>
                {isManju && !isSelected && (
                  <span className="text-[9px] bg-court-800 text-slate-400 px-1 py-0.2 rounded font-normal">
                    away
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. TOURNAMENT SERIES PROGRESSION & BRACKET HEADER */}
      {series && (
        <div className="bg-[#111f1a] border-2 border-court-600 rounded-2xl p-4 mb-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3 border-b border-court-700/80 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-black shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-extrabold text-white tracking-wide">
                    Tournament Series
                  </h2>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30">
                    {series.totalPlayers} Players • {series.matches.length} Matches
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {series.format === '7_players_odd_series' && 'Round 1 ➔ Semi-Final (Odd Rule) ➔ Grand Final 🏆'}
                  {series.format === '6_players_semi_final' && 'Semi-Final ➔ Grand Final 🏆'}
                  {series.format === '8_players_bracket' && 'Semi 1 & Semi 2 ➔ Grand Final 🏆'}
                  {series.format === '4_players_final' && 'Direct Grand Final 🏆'}
                  {series.format === '5_players_series' && 'Semi-Final ➔ Grand Final 🏆'}
                </p>
              </div>
            </div>

            {/* Toggle Random vs Custom Teams + Shuffle Button */}
            <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
              <div className="flex items-center p-1 rounded-xl bg-court-800 border border-court-600">
                <button
                  type="button"
                  onClick={() => {
                    setTeamMode('random');
                    startNewSeries();
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    teamMode === 'random'
                      ? 'bg-gator-lime text-black font-extrabold shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  title="Randomly shuffle active players into teams"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>Random</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTeamMode('custom');
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    teamMode === 'custom'
                      ? 'bg-gator-orange text-black font-extrabold shadow-sm'
                      : 'text-slate-300 hover:text-white'
                  }`}
                  title="Select and assign custom teams manually"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Custom Teams</span>
                </button>
              </div>

              {teamMode === 'random' && (
                <button
                  type="button"
                  onClick={() => {
                    setSeriesNumber((prev) => prev + 1);
                    startNewSeries();
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-court-800 hover:bg-court-750 border border-court-600 text-gator-lime text-xs font-bold shadow-sm transition-all min-h-[38px] active:scale-95"
                  title="Re-shuffle teams randomly"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Re-Shuffle</span>
                </button>
              )}
            </div>
          </div>

          {/* CUSTOM TEAM SELECTOR (Visible when Custom Teams is selected) */}
          {teamMode === 'custom' && (
            <div className="mb-4 p-3.5 rounded-xl bg-[#0b1410] border border-amber-500/50 shadow-inner animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-2.5 pb-2 border-b border-court-700/60">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                  <Users className="w-4 h-4 text-amber-400" />
                  <span>Custom Team Builder — Assign Players to Teams</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">
                  {availablePool.length} Active Players
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                {/* Team A */}
                <div className="p-2.5 rounded-xl bg-court-800/90 border border-gator-lime/50">
                  <span className="text-[11px] font-black text-gator-lime uppercase tracking-wider block mb-1.5">
                    🏸 Team A
                  </span>
                  <div className="space-y-1.5">
                    <select
                      value={customTeamA[0]}
                      onChange={(e) => handleUpdateCustomSlot('teamA', 0, e.target.value)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-gator-lime"
                    >
                      <option value="">Slot 1: Select Player</option>
                      {availablePool.map((p) => (
                        <option
                          key={p.id}
                          value={p.id}
                          disabled={isPlayerSelectedElsewhere(p.id, 'teamA', 0)}
                        >
                          {p.name} {isPlayerSelectedElsewhere(p.id, 'teamA', 0) ? '(Picked)' : ''}
                        </option>
                      ))}
                    </select>
                    <select
                      value={customTeamA[1]}
                      onChange={(e) => handleUpdateCustomSlot('teamA', 1, e.target.value)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-gator-lime"
                    >
                      <option value="">Slot 2: Select Player</option>
                      {availablePool.map((p) => (
                        <option
                          key={p.id}
                          value={p.id}
                          disabled={isPlayerSelectedElsewhere(p.id, 'teamA', 1)}
                        >
                          {p.name} {isPlayerSelectedElsewhere(p.id, 'teamA', 1) ? '(Picked)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Team B */}
                <div className="p-2.5 rounded-xl bg-court-800/90 border border-orange-500/50">
                  <span className="text-[11px] font-black text-orange-400 uppercase tracking-wider block mb-1.5">
                    🏸 Team B
                  </span>
                  <div className="space-y-1.5">
                    <select
                      value={customTeamB[0]}
                      onChange={(e) => handleUpdateCustomSlot('teamB', 0, e.target.value)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-orange-400"
                    >
                      <option value="">Slot 1: Select Player</option>
                      {availablePool.map((p) => (
                        <option
                          key={p.id}
                          value={p.id}
                          disabled={isPlayerSelectedElsewhere(p.id, 'teamB', 0)}
                        >
                          {p.name} {isPlayerSelectedElsewhere(p.id, 'teamB', 0) ? '(Picked)' : ''}
                        </option>
                      ))}
                    </select>
                    <select
                      value={customTeamB[1]}
                      onChange={(e) => handleUpdateCustomSlot('teamB', 1, e.target.value)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-orange-400"
                    >
                      <option value="">Slot 2: Select Player</option>
                      {availablePool.map((p) => (
                        <option
                          key={p.id}
                          value={p.id}
                          disabled={isPlayerSelectedElsewhere(p.id, 'teamB', 1)}
                        >
                          {p.name} {isPlayerSelectedElsewhere(p.id, 'teamB', 1) ? '(Picked)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Team C (if 6, 7, or 8 players) */}
                {series.teamsDistributed.teamC && (
                  <div className="p-2.5 rounded-xl bg-court-800/90 border border-cyan-500/50">
                    <span className="text-[11px] font-black text-cyan-400 uppercase tracking-wider block mb-1.5">
                      🏸 Team C
                    </span>
                    <div className="space-y-1.5">
                      <select
                        value={customTeamC[0]}
                        onChange={(e) => handleUpdateCustomSlot('teamC', 0, e.target.value)}
                        className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-cyan-400"
                      >
                        <option value="">Slot 1: Select Player</option>
                        {availablePool.map((p) => (
                          <option
                            key={p.id}
                            value={p.id}
                            disabled={isPlayerSelectedElsewhere(p.id, 'teamC', 0)}
                          >
                            {p.name} {isPlayerSelectedElsewhere(p.id, 'teamC', 0) ? '(Picked)' : ''}
                          </option>
                        ))}
                      </select>
                      <select
                        value={customTeamC[1]}
                        onChange={(e) => handleUpdateCustomSlot('teamC', 1, e.target.value)}
                        className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-cyan-400"
                      >
                        <option value="">Slot 2: Select Player</option>
                        {availablePool.map((p) => (
                          <option
                            key={p.id}
                            value={p.id}
                            disabled={isPlayerSelectedElsewhere(p.id, 'teamC', 1)}
                          >
                            {p.name} {isPlayerSelectedElsewhere(p.id, 'teamC', 1) ? '(Picked)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* Single Odd Player D (if 7 players) */}
                {series.teamsDistributed.singlePlayerD !== undefined && (
                  <div className="p-2.5 rounded-xl bg-court-800/90 border border-amber-400/50">
                    <span className="text-[11px] font-black text-amber-300 uppercase tracking-wider block mb-1.5">
                      🏸 Odd Player (Single)
                    </span>
                    <div className="space-y-1.5">
                      <select
                        value={customOddD}
                        onChange={(e) => handleUpdateCustomSlot('oddD', 0, e.target.value)}
                        className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-amber-400"
                      >
                        <option value="">Select Odd Player</option>
                        {availablePool.map((p) => (
                          <option
                            key={p.id}
                            value={p.id}
                            disabled={isPlayerSelectedElsewhere(p.id, 'oddD', 0)}
                          >
                            {p.name} {isPlayerSelectedElsewhere(p.id, 'oddD', 0) ? '(Picked)' : ''}
                          </option>
                        ))}
                      </select>
                      <p className="text-[10px] text-slate-400 italic">
                        Plays in Semi-Final with Match 1 loser
                      </p>
                    </div>
                  </div>
                )}

                {/* Team D (if 8 players) */}
                {series.teamsDistributed.teamD && (
                  <div className="p-2.5 rounded-xl bg-court-800/90 border border-purple-500/50">
                    <span className="text-[11px] font-black text-purple-400 uppercase tracking-wider block mb-1.5">
                      🏸 Team D
                    </span>
                    <div className="space-y-1.5">
                      <select
                        value={customTeamD[0]}
                        onChange={(e) => handleUpdateCustomSlot('teamD', 0, e.target.value)}
                        className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-purple-400"
                      >
                        <option value="">Slot 1: Select Player</option>
                        {availablePool.map((p) => (
                          <option
                            key={p.id}
                            value={p.id}
                            disabled={isPlayerSelectedElsewhere(p.id, 'teamD', 0)}
                          >
                            {p.name} {isPlayerSelectedElsewhere(p.id, 'teamD', 0) ? '(Picked)' : ''}
                          </option>
                        ))}
                      </select>
                      <select
                        value={customTeamD[1]}
                        onChange={(e) => handleUpdateCustomSlot('teamD', 1, e.target.value)}
                        className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white font-medium focus:ring-1 focus:ring-purple-400"
                      >
                        <option value="">Slot 2: Select Player</option>
                        {availablePool.map((p) => (
                          <option
                            key={p.id}
                            value={p.id}
                            disabled={isPlayerSelectedElsewhere(p.id, 'teamD', 1)}
                          >
                            {p.name} {isPlayerSelectedElsewhere(p.id, 'teamD', 1) ? '(Picked)' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Tournament Champion Banner if Series Completed */}
          {series.isCompleted && series.championTeam && (
            <div className="bg-gradient-to-r from-amber-500/20 via-gator-lime/20 to-amber-500/20 border-2 border-amber-400/60 rounded-xl p-3.5 mb-3 text-center shadow-lg animate-in fade-in zoom-in-95 duration-300">
              <div className="inline-flex items-center justify-center gap-1.5 text-amber-400 font-black text-sm uppercase tracking-wider mb-1">
                <Crown className="w-5 h-5 text-amber-400" />
                <span>Tournament Champions</span>
                <Crown className="w-5 h-5 text-amber-400" />
              </div>
              <div className="text-lg font-black text-white">
                🏆 {getPlayer(series.championTeam[0])?.name} &amp; {getPlayer(series.championTeam[1])?.name} 🏆
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Series completed! All matches logged. Ready for the next tournament showdown?
              </p>
              <button
                type="button"
                onClick={() => {
                  setSeriesNumber((prev) => prev + 1);
                  startNewSeries();
                }}
                className="mt-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-black font-black text-xs shadow-md transition-all active:scale-95"
              >
                Start Next Tournament Series 🏸
              </button>
            </div>
          )}

          {/* Series Matches Progression Grid */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Series Matches Progression
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {series.matches.map((m) => {
                const isFocused = focusedMatchIndex === m.matchIndex;
                const isLive = series.currentMatchIndex === m.matchIndex && !m.isCompleted;
                const a1Name = getPlayer(m.teamA.slot1PlayerId)?.name || 'TBD';
                const a2Name = getPlayer(m.teamA.slot2PlayerId)?.name || 'TBD';
                const b1Name = getPlayer(m.teamB.slot1PlayerId)?.name || 'TBD';
                const b2Name = getPlayer(m.teamB.slot2PlayerId)?.name || 'TBD';

                return (
                  <button
                    key={m.matchIndex}
                    type="button"
                    onClick={() => switchFocusedMatch(m.matchIndex)}
                    className={`p-2.5 rounded-xl border text-left transition-all relative overflow-hidden ${
                      isFocused
                        ? 'border-gator-lime bg-[#162923] shadow-lime-glow ring-1 ring-gator-lime'
                        : m.isCompleted
                        ? 'border-court-700 bg-[#0b1410] opacity-80'
                        : isLive
                        ? 'border-amber-400/60 bg-[#162119]'
                        : 'border-court-750 bg-[#0b1410] opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-extrabold text-slate-300 truncate">
                        {m.stageName}
                      </span>
                      {m.isCompleted ? (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-gator-lime/20 text-gator-lime font-black">
                          DONE ✓
                        </span>
                      ) : isLive ? (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-400/20 text-amber-300 font-black animate-pulse">
                          LIVE 🏸
                        </span>
                      ) : (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-court-800 text-slate-400 font-mono">
                          UP NEXT
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] font-bold text-white truncate">
                      {a1Name} &amp; {a2Name}
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center justify-between">
                      <span>vs {b1Name} &amp; {b2Name}</span>
                      {m.scoreA !== undefined && m.scoreB !== undefined && (
                        <span className="font-mono font-bold text-amber-300">
                          {m.scoreA}-{m.scoreB}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 7-Player Special: Loser Selection Prompt for Match 2 */}
          {series.format === '7_players_odd_series' && match1?.isCompleted && series.currentMatchIndex === 2 && (
            <div className="mt-3 pt-3 border-t border-court-700/80 bg-[#0b1410] p-3 rounded-xl border border-amber-500/40">
              <div className="flex items-center justify-between text-xs font-bold text-amber-300 mb-1.5">
                <span>Semi-Final Setup: Pair Odd Player with Match 1 Loser</span>
                <span className="text-[10px] text-slate-400">Odd Player: {getPlayer(series.teamsDistributed.singlePlayerD)?.name}</span>
              </div>
              <p className="text-[11px] text-slate-300 mb-2">
                Which player from the losing team pairs with <strong className="text-amber-400">{getPlayer(series.teamsDistributed.singlePlayerD)?.name}</strong> for Match 2?
              </p>
              <div className="grid grid-cols-2 gap-2">
                {m1Losers.map((loserId) => {
                  const isSelected = chosenLoserId === loserId;
                  return (
                    <button
                      key={loserId}
                      type="button"
                      onClick={() => {
                        setChosenLoserId(loserId);
                        // Update Slot B2 with chosen loser
                        setB2(loserId);
                      }}
                      className={`p-2 rounded-lg text-xs font-bold transition-all border ${
                        isSelected
                          ? 'bg-amber-400 text-black border-amber-400 font-black shadow-sm'
                          : 'bg-court-800 text-slate-200 border-court-600 hover:border-court-500'
                      }`}
                    >
                      Pair {getPlayer(loserId)?.name} + {getPlayer(series.teamsDistributed.singlePlayerD)?.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {validationError && (
        <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-medium flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-red-400" />
          <span>{validationError}</span>
        </div>
      )}

      {/* 3. CURRENT MATCH FORM ON COURT */}
      <form onSubmit={handleSubmitMatch} className="space-y-4">
        {/* Match Header Indicator */}
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-gator-lime flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            <span>Currently on Court: {currentMatch?.stageName || 'Active Match'}</span>
          </span>
          <span className="text-[11px] text-slate-400 font-mono">
            Match {focusedMatchIndex} of {series?.matches.length || 1}
          </span>
        </div>

        {/* Badminton Court Visualizer Container */}
        <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-4 shadow-xl relative overflow-hidden court-pattern">
          {/* Court center line */}
          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-court-600/40 pointer-events-none" />

          <div className="grid grid-cols-2 gap-3 relative z-10">
            {/* TEAM A */}
            <div className={`p-3.5 rounded-xl border transition-all ${
              winner === 'teamA' 
                ? 'bg-[#162923]/90 border-gator-lime/80 shadow-lime-glow' 
                : 'bg-[#0d1713]/80 border-court-700'
            }`}>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-gator-lime flex items-center gap-1">
                  🏸 Team A
                </span>
                {winner === 'teamA' && (
                  <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-gator-lime text-black">
                    WINNER
                  </span>
                )}
              </div>

              {/* Slot 1 */}
              <div className="mb-2.5">
                <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Slot 1</span>
                  {mode === 'strict_slots' && (
                    <span className="text-[10px] text-gator-lime font-mono">
                      vs B1 ({useIndividualStakes ? slot1Stake : baseStake} 🍾)
                    </span>
                  )}
                </label>
                <select
                  aria-label="Team A Slot 1 Player"
                  value={a1}
                  onChange={(e) => setA1(e.target.value)}
                  className="w-full bg-[#0b1410] border border-court-600 rounded-lg px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-gator-lime transition-colors min-h-[44px]"
                >
                  <option value="" disabled>Select Player</option>
                  {activePlayers.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === a2 || p.id === b1 || p.id === b2}>
                      {p.name} {p.id === a2 || p.id === b1 || p.id === b2 ? '(selected)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Slot 2 */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Slot 2</span>
                  {mode === 'strict_slots' && (
                    <span className="text-[10px] text-gator-lime font-mono">
                      vs B2 ({useIndividualStakes ? slot2Stake : baseStake} 🍾)
                    </span>
                  )}
                </label>
                <select
                  aria-label="Team A Slot 2 Player"
                  value={a2}
                  onChange={(e) => setA2(e.target.value)}
                  className="w-full bg-[#0b1410] border border-court-600 rounded-lg px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-gator-lime transition-colors min-h-[44px]"
                >
                  <option value="" disabled>Select Player</option>
                  {activePlayers.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === a1 || p.id === b1 || p.id === b2}>
                      {p.name} {p.id === a1 || p.id === b1 || p.id === b2 ? '(selected)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* TEAM B */}
            <div className={`p-3.5 rounded-xl border transition-all ${
              winner === 'teamB' 
                ? 'bg-[#221a15]/90 border-gator-orange/80 shadow-orange-glow' 
                : 'bg-[#0d1713]/80 border-court-700'
            }`}>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-gator-orange flex items-center gap-1">
                  🏸 Team B
                </span>
                {winner === 'teamB' && (
                  <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-gator-orange text-black">
                    WINNER
                  </span>
                )}
              </div>

              {/* Slot 1 */}
              <div className="mb-2.5">
                <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Slot 1</span>
                  {mode === 'strict_slots' && (
                    <span className="text-[10px] text-gator-orange font-mono">
                      vs A1 ({useIndividualStakes ? slot1Stake : baseStake} 🍾)
                    </span>
                  )}
                </label>
                <select
                  aria-label="Team B Slot 1 Player"
                  value={b1}
                  onChange={(e) => setB1(e.target.value)}
                  className="w-full bg-[#0b1410] border border-court-600 rounded-lg px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-gator-orange transition-colors min-h-[44px]"
                >
                  <option value="" disabled>Select Player</option>
                  {activePlayers.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === a1 || p.id === a2 || p.id === b2}>
                      {p.name} {p.id === a1 || p.id === a2 || p.id === b2 ? '(selected)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {/* Slot 2 */}
              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Slot 2</span>
                  {mode === 'strict_slots' && (
                    <span className="text-[10px] text-gator-orange font-mono">
                      vs A2 ({useIndividualStakes ? slot2Stake : baseStake} 🍾)
                    </span>
                  )}
                </label>
                <select
                  aria-label="Team B Slot 2 Player"
                  value={b2}
                  onChange={(e) => setB2(e.target.value)}
                  className="w-full bg-[#0b1410] border border-court-600 rounded-lg px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-gator-orange transition-colors min-h-[44px]"
                >
                  <option value="" disabled>Select Player</option>
                  {activePlayers.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === a1 || p.id === a2 || p.id === b1}>
                      {p.name} {p.id === a1 || p.id === a2 || p.id === b1 ? '(selected)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 1-to-1 Betting Matchups */}
          <div className="mt-3 pt-3 border-t border-court-700/60 flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px] text-slate-300 bg-[#0b1410]/80 px-2.5 py-1.5 rounded-lg border border-court-800">
              <span className="font-bold text-gator-lime">{a1Player?.name || 'A1'}</span>
              <span className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                <ArrowRightLeft className="w-3 h-3 text-slate-500" />
                Slot 1 Matchup ({useIndividualStakes ? slot1Stake : baseStake} 🍾)
                <ArrowRightLeft className="w-3 h-3 text-slate-500" />
              </span>
              <span className="font-bold text-gator-orange">{b1Player?.name || 'B1'}</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-300 bg-[#0b1410]/80 px-2.5 py-1.5 rounded-lg border border-court-800">
              <span className="font-bold text-gator-lime">{a2Player?.name || 'A2'}</span>
              <span className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                <ArrowRightLeft className="w-3 h-3 text-slate-500" />
                Slot 2 Matchup ({useIndividualStakes ? slot2Stake : baseStake} 🍾)
                <ArrowRightLeft className="w-3 h-3 text-slate-500" />
              </span>
              <span className="font-bold text-gator-orange">{b2Player?.name || 'B2'}</span>
            </div>
          </div>
        </div>

        {/* Stake Controls */}
        <div className="bg-[#111f1a] border border-court-700 rounded-xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Wine className="w-4 h-4 text-gator-lime" />
              <span className="text-xs font-bold text-white">Gatorade Stakes</span>
            </div>

            <div className="flex items-center gap-1 bg-[#0b1410] p-0.5 rounded-lg border border-court-750">
              <button
                type="button"
                onClick={() => setUseIndividualStakes(false)}
                className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                  !useIndividualStakes
                    ? 'bg-gator-lime text-black font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Same for All
              </button>
              <button
                type="button"
                onClick={() => setUseIndividualStakes(true)}
                className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                  useIndividualStakes
                    ? 'bg-gator-lime text-black font-black'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Custom per Matchup
              </button>
            </div>
          </div>

          {!useIndividualStakes ? (
            <div className="flex items-center justify-between bg-[#0b1410] p-2 rounded-xl border border-court-750">
              <span className="text-xs text-slate-300 font-medium">Base Stake per Player</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBaseStake((prev) => Math.max(1, prev - 1))}
                  className="w-9 h-9 rounded-lg bg-court-800 hover:bg-court-700 border border-court-600 text-white flex items-center justify-center font-black active:scale-95 transition-all min-h-[44px] min-w-[44px]"
                  aria-label="Decrease Stake"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <div className="w-10 text-center font-black text-base text-white">
                  {baseStake} 🍾
                </div>
                <button
                  type="button"
                  onClick={() => setBaseStake((prev) => Math.min(10, prev + 1))}
                  className="w-9 h-9 rounded-lg bg-court-800 hover:bg-court-700 border border-court-600 text-white flex items-center justify-center font-black active:scale-95 transition-all min-h-[44px] min-w-[44px]"
                  aria-label="Increase Stake"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between bg-[#0b1410] p-2 rounded-xl border border-court-750">
                <div>
                  <span className="text-xs font-bold text-white block">
                    Slot 1: {a1Player?.name || 'A1'} vs {b1Player?.name || 'B1'}
                  </span>
                  <span className="text-[10px] text-slate-400">Raised individual bet</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSlot1Stake((prev) => Math.max(1, prev - 1))}
                    className="w-9 h-9 rounded-lg bg-court-800 hover:bg-court-700 text-white font-black flex items-center justify-center min-h-[44px] min-w-[44px]"
                  >
                    -
                  </button>
                  <div className="w-10 text-center font-black text-sm text-gator-lime">
                    {slot1Stake} 🍾
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlot1Stake((prev) => Math.min(10, prev + 1))}
                    className="w-9 h-9 rounded-lg bg-court-800 hover:bg-court-700 text-white font-black flex items-center justify-center min-h-[44px] min-w-[44px]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-[#0b1410] p-2 rounded-xl border border-court-750">
                <div>
                  <span className="text-xs font-bold text-white block">
                    Slot 2: {a2Player?.name || 'A2'} vs {b2Player?.name || 'B2'}
                  </span>
                  <span className="text-[10px] text-slate-400">Raised individual bet</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSlot2Stake((prev) => Math.max(1, prev - 1))}
                    className="w-9 h-9 rounded-lg bg-court-800 hover:bg-court-700 text-white font-black flex items-center justify-center min-h-[44px] min-w-[44px]"
                  >
                    -
                  </button>
                  <div className="w-10 text-center font-black text-sm text-gator-orange">
                    {slot2Stake} 🍾
                  </div>
                  <button
                    type="button"
                    onClick={() => setSlot2Stake((prev) => Math.min(10, prev + 1))}
                    className="w-9 h-9 rounded-lg bg-court-800 hover:bg-court-700 text-white font-black flex items-center justify-center min-h-[44px] min-w-[44px]"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bet Mode Selector */}
          <div className="pt-2 border-t border-court-800">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-gator-orange" />
                Betting Mode
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                {mode === 'strict_slots' ? 'Strict Slot-to-Slot' : 'Pool Mode'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 bg-[#0b1410] p-1 rounded-lg border border-court-750">
              <button
                type="button"
                onClick={() => setMode('strict_slots')}
                className={`py-2 px-2 rounded-md text-[11px] font-bold transition-all min-h-[40px] flex items-center justify-center ${
                  mode === 'strict_slots'
                    ? 'bg-gator-lime text-black shadow-sm font-extrabold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Strict Slot-to-Slot
              </button>
              <button
                type="button"
                onClick={() => setMode('pool')}
                className={`py-2 px-2 rounded-md text-[11px] font-bold transition-all min-h-[40px] flex items-center justify-center ${
                  mode === 'pool'
                    ? 'bg-gator-lime text-black shadow-sm font-extrabold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Pool Mode
              </button>
            </div>
          </div>

          {/* Side Bets / Extra Bets */}
          <div className="pt-2 border-t border-court-800">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-slate-300">
                Extra Side Bets ({sideBets.length})
              </span>
              <button
                type="button"
                onClick={() => setShowAddSideBet((prev) => !prev)}
                className="text-xs text-gator-lime font-bold hover:underline flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showAddSideBet ? 'Cancel' : 'Add Side Bet'}</span>
              </button>
            </div>

            {sideBets.map((sb, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-xs bg-[#0b1410] p-2 rounded-lg mb-1 border border-court-750"
              >
                <span>
                  <strong className="text-gator-orange">{getPlayer(sb.debtorId)?.name}</strong> owes{' '}
                  <strong className="text-gator-lime">{getPlayer(sb.creditorId)?.name}</strong>:{' '}
                  <span className="font-mono font-bold text-white">{sb.amount} 🍾</span>{' '}
                  {sb.reason && <span className="text-slate-400">({sb.reason})</span>}
                </span>
                <button
                  type="button"
                  onClick={() => removeSideBet(idx)}
                  className="text-red-400 hover:text-red-300 font-bold px-1.5"
                >
                  ✕
                </button>
              </div>
            ))}

            {showAddSideBet && (
              <div className="bg-[#0b1410] p-3 rounded-xl border border-court-700 space-y-2 mt-2">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Debtor (Payer)</label>
                    <select
                      value={sideDebtor}
                      onChange={(e) => setSideDebtor(e.target.value)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-gator-orange min-h-[44px]"
                    >
                      <option value="">Select Debtor</option>
                      {[a1, a2, b1, b2].filter(Boolean).map((id) => (
                        <option key={id} value={id}>{getPlayer(id)?.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Creditor (Receiver)</label>
                    <select
                      value={sideCreditor}
                      onChange={(e) => setSideCreditor(e.target.value)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-gator-lime min-h-[44px]"
                    >
                      <option value="">Select Creditor</option>
                      {[a1, a2, b1, b2].filter(Boolean).map((id) => (
                        <option key={id} value={id} disabled={id === sideDebtor}>{getPlayer(id)?.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="w-24">
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Bottles</label>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      value={sideAmount}
                      onChange={(e) => setSideAmount(parseInt(e.target.value, 10) || 1)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-center text-white min-h-[44px]"
                    />
                  </div>
                  <div className="flex-1">
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">Reason</label>
                    <input
                      type="text"
                      value={sideNote}
                      onChange={(e) => setSideNote(e.target.value)}
                      placeholder="e.g. Side smash bet"
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-white min-h-[44px]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddSideBet}
                  className="w-full py-2 rounded-lg bg-court-700 hover:bg-court-600 text-xs font-bold text-white min-h-[44px]"
                >
                  Save Side Bet
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Optional Score & Notes */}
        <div className="bg-[#111f1a] border border-court-700 rounded-xl p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-slate-400 mb-1">Score (Team A)</label>
              <input
                type="number"
                min="0"
                max="99"
                value={scoreA}
                onChange={(e) => setScoreA(e.target.value)}
                placeholder="21"
                className="w-full bg-[#0b1410] border border-court-600 rounded-lg px-3 py-2 text-xs font-bold text-white text-center focus:outline-none focus:border-gator-lime min-h-[44px]"
              />
            </div>
            <span className="text-slate-500 font-bold mt-4">:</span>
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-slate-400 mb-1">Score (Team B)</label>
              <input
                type="number"
                min="0"
                max="99"
                value={scoreB}
                onChange={(e) => setScoreB(e.target.value)}
                placeholder="18"
                className="w-full bg-[#0b1410] border border-court-600 rounded-lg px-3 py-2 text-xs font-bold text-white text-center focus:outline-none focus:border-gator-orange min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Match notes (e.g. Final decider smash point)"
              className="w-full bg-[#0b1410] border border-court-600 rounded-lg px-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-court-500 min-h-[44px]"
            />
          </div>
        </div>

        {/* Winner Selector Buttons */}
        <div>
          <label className="block text-xs font-bold text-slate-300 uppercase tracking-wider mb-2">
            Select Winning Team
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setWinner('teamA')}
              className={`py-3.5 px-4 rounded-xl border text-sm font-extrabold flex items-center justify-center gap-2 transition-all min-h-[48px] active:scale-98 ${
                winner === 'teamA'
                  ? 'bg-gator-lime text-black border-gator-lime shadow-lime-glow font-black'
                  : 'bg-[#111f1a] border-court-700 text-slate-300 hover:border-court-600'
              }`}
            >
              <Trophy className="w-5 h-5 stroke-[2.5]" />
              <span>Team A Won</span>
            </button>

            <button
              type="button"
              onClick={() => setWinner('teamB')}
              className={`py-3.5 px-4 rounded-xl border text-sm font-extrabold flex items-center justify-center gap-2 transition-all min-h-[48px] active:scale-98 ${
                winner === 'teamB'
                  ? 'bg-gator-orange text-black border-gator-orange shadow-orange-glow font-black'
                  : 'bg-[#111f1a] border-court-700 text-slate-300 hover:border-court-600'
              }`}
            >
              <Trophy className="w-5 h-5 stroke-[2.5]" />
              <span>Team B Won</span>
            </button>
          </div>
        </div>

        {/* Submit Match Button */}
        <button
          type="submit"
          className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-gator-lime via-lime-400 to-emerald-400 text-black font-black text-sm uppercase tracking-wider shadow-lime-glow hover:brightness-105 active:scale-98 transition-all flex items-center justify-center gap-2 min-h-[52px]"
        >
          <Zap className="w-5 h-5 stroke-[2.5]" />
          <span>
            {currentMatch?.matchIndex === (series?.matches.length || 1)
              ? 'Record Match & Crown Champions 🏆'
              : `Record Match ${currentMatch?.matchIndex} & Advance Series`}
          </span>
        </button>

        {/* Helper link to roster management */}
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={onOpenRoster}
            className="text-xs text-slate-400 hover:text-gator-lime transition-colors underline"
          >
            Manage Player Roster ({activePlayers.length} total players including Manju)
          </button>
        </div>
      </form>
    </div>
  );
};

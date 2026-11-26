import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Player, BetMode, DebtRecord, ShuffledTeamsDistribution } from '../types';
import { 
  Shuffle, 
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
  Sparkles,
  UserCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';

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

  // Distribution of all shuffled teams (Team A, B, C, and D / Single Player D)
  const [distribution, setDistribution] = useState<ShuffledTeamsDistribution | null>(null);

  // Slots selection for the active court match
  const [a1, setA1] = useState<string>('');
  const [a2, setA2] = useState<string>('');
  const [b1, setB1] = useState<string>('');
  const [b2, setB2] = useState<string>('');

  // Active match label (e.g. "Match 1: Team A vs Team B")
  const [activeMatchLabel, setActiveMatchLabel] = useState<string>('Match 1 (Team A vs Team B)');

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

  // Shuffling logic for all present players
  const performShuffle = useCallback(() => {
    const pool = sessionPlayers.length >= 4 ? sessionPlayers : activePlayers;
    if (pool.length < 4) {
      setValidationError('Need at least 4 active players to shuffle teams.');
      return;
    }

    // High entropy Fisher-Yates shuffle
    const shuffled = [...pool].map((p) => p.id);
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const dist: ShuffledTeamsDistribution = {
      teamA: [shuffled[0], shuffled[1]],
      teamB: [shuffled[2], shuffled[3]],
      totalPresent: shuffled.length,
    };

    if (shuffled.length >= 6) {
      dist.teamC = [shuffled[4], shuffled[5]];
    }

    if (shuffled.length === 5) {
      dist.singlePlayerD = shuffled[4];
    } else if (shuffled.length === 7) {
      dist.singlePlayerD = shuffled[6];
    } else if (shuffled.length >= 8) {
      dist.teamD = [shuffled[6], shuffled[7]];
    }

    setDistribution(dist);

    // Auto-load Team A and Team B into the court
    setA1(dist.teamA[0]);
    setA2(dist.teamA[1]);
    setB1(dist.teamB[0]);
    setB2(dist.teamB[1]);
    setActiveMatchLabel('Match 1: Team A vs Team B');
    setValidationError(null);
  }, [sessionPlayers, activePlayers]);

  // Initial load distribution if none exists
  useEffect(() => {
    if (!distribution && activePlayers.length >= 4) {
      performShuffle();
    }
  }, [distribution, activePlayers.length, performShuffle]);

  // Load Match 1 into Court
  const handleLoadMatch1 = () => {
    if (!distribution) return;
    setA1(distribution.teamA[0]);
    setA2(distribution.teamA[1]);
    setB1(distribution.teamB[0]);
    setB2(distribution.teamB[1]);
    setActiveMatchLabel('Match 1: Team A vs Team B');
    setValidationError(null);
  };

  // Load Match 2 for 7-Player Odd Rule: Team C vs (Single Player D + Loser)
  const handleLoadOddMatch2 = (chosenLoserId: string) => {
    if (!distribution || !distribution.teamC || !distribution.singlePlayerD) return;
    const singleName = getPlayer(distribution.singlePlayerD)?.name || 'Single Player';
    const loserName = getPlayer(chosenLoserId)?.name || 'Loser';

    // Team C becomes Court Team A, and [Single Player D, Chosen Loser] becomes Court Team B
    setA1(distribution.teamC[0]);
    setA2(distribution.teamC[1]);
    setB1(distribution.singlePlayerD);
    setB2(chosenLoserId);
    setActiveMatchLabel(`Match 2: Team C vs Team D (${singleName} & ${loserName})`);
    setNotes(`Match 2 (7-Player Odd Rule): Team C vs Team D (${singleName} & ${loserName})`);
    setValidationError(null);
  };

  // Load Match 2 for 8 Players (Team C vs Team D)
  const handleLoadMatch2EightPlayers = () => {
    if (!distribution || !distribution.teamC || !distribution.teamD) return;
    setA1(distribution.teamC[0]);
    setA2(distribution.teamC[1]);
    setB1(distribution.teamD[0]);
    setB2(distribution.teamD[1]);
    setActiveMatchLabel('Match 2: Team C vs Team D');
    setNotes('Match 2: Team C vs Team D');
    setValidationError(null);
  };

  // Add side bet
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

  // Submit Match
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const selectedSlots = [a1, a2, b1, b2];
    if (selectedSlots.some((id) => !id)) {
      setValidationError('Please select players for all 4 slots.');
      return;
    }

    const uniqueCount = new Set(selectedSlots).size;
    if (uniqueCount !== 4) {
      setValidationError('All 4 slots must have distinct players. No duplicates allowed!');
      return;
    }

    setValidationError(null);

    // Celebration confetti
    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.7 },
        colors: winner === 'teamA' ? ['#a3e635', '#bef264', '#ffffff'] : ['#fb923c', '#fdba74', '#ffffff'],
      });
    } catch {
      // ignore
    }

    onRecordMatch({
      teamA: { slot1PlayerId: a1, slot2PlayerId: a2 },
      teamB: { slot1PlayerId: b1, slot2PlayerId: b2 },
      winner,
      stake: baseStake,
      slot1Stake: useIndividualStakes ? slot1Stake : baseStake,
      slot2Stake: useIndividualStakes ? slot2Stake : baseStake,
      mode,
      scoreA: scoreA.trim() !== '' ? parseInt(scoreA, 10) : undefined,
      scoreB: scoreB.trim() !== '' ? parseInt(scoreB, 10) : undefined,
      notes: notes.trim() || undefined,
      sideBets: sideBets.length > 0 ? sideBets : undefined,
    });

    // Reset optional fields
    setScoreA('');
    setScoreB('');
    setNotes('');
    setSideBets([]);
  };

  const a1Player = getPlayer(a1);
  const a2Player = getPlayer(a2);
  const b1Player = getPlayer(b1);
  const b2Player = getPlayer(b2);

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* 1. Session Attendance Selector (Select 5, 6, 7 or 8 players) */}
      <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-3.5 mb-4 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gator-lime" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Today's Session Attendance
            </span>
            <span className="px-2 py-0.5 rounded-full bg-court-800 border border-court-700 text-gator-lime text-[11px] font-black">
              {sessionPlayers.length} Present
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

        {/* Player attendance chips */}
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
                title={isManju ? 'Manju (rarely comes, click to toggle)' : undefined}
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

      {/* 2. PROMINENT SECTION: DISTRIBUTED SHUFFLED TEAMS (Directly Above Court) */}
      <div className="bg-[#111f1a] border-2 border-court-600 rounded-2xl p-4 mb-4 shadow-xl">
        <div className="flex items-center justify-between mb-3 border-b border-court-700/80 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gator-lime/20 text-gator-lime flex items-center justify-center font-black">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-white tracking-wide">
                Distributed Shuffled Teams
              </h2>
              <p className="text-[11px] text-slate-400">
                Randomized from {sessionPlayers.length || activePlayers.length} active players
              </p>
            </div>
          </div>

          {/* Shuffle All Button */}
          <button
            type="button"
            onClick={performShuffle}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-gator-lime to-emerald-400 text-black font-black text-xs shadow-lime-glow hover:brightness-105 active:scale-95 transition-all min-h-[40px]"
          >
            <RotateCw className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Re-Shuffle All</span>
          </button>
        </div>

        {/* Distributed Teams Grid (A, B, C, and D / Single Player) */}
        {distribution && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2 text-xs">
              {/* Team A Card */}
              <div className="bg-[#0b1410] border border-gator-lime/40 p-2.5 rounded-xl relative overflow-hidden">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black uppercase text-gator-lime flex items-center gap-1">
                    🏸 Team A
                  </span>
                  <span className="text-[9px] px-1.5 py-0.2 bg-gator-lime/20 text-gator-lime rounded font-mono font-bold">
                    Match 1
                  </span>
                </div>
                <div className="font-extrabold text-white text-xs truncate">
                  {getPlayer(distribution.teamA[0])?.name} &amp; {getPlayer(distribution.teamA[1])?.name}
                </div>
              </div>

              {/* Team B Card */}
              <div className="bg-[#0b1410] border border-gator-orange/40 p-2.5 rounded-xl relative overflow-hidden">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-black uppercase text-gator-orange flex items-center gap-1">
                    🏸 Team B
                  </span>
                  <span className="text-[9px] px-1.5 py-0.2 bg-gator-orange/20 text-gator-orange rounded font-mono font-bold">
                    Match 1
                  </span>
                </div>
                <div className="font-extrabold text-white text-xs truncate">
                  {getPlayer(distribution.teamB[0])?.name} &amp; {getPlayer(distribution.teamB[1])?.name}
                </div>
              </div>

              {/* Team C Card (if >= 6 players) */}
              {distribution.teamC && (
                <div className="bg-[#0b1410] border border-sky-500/40 p-2.5 rounded-xl relative overflow-hidden">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase text-sky-400 flex items-center gap-1">
                      🏸 Team C
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-sky-500/20 text-sky-300 rounded font-mono font-bold">
                      Match 2
                    </span>
                  </div>
                  <div className="font-extrabold text-white text-xs truncate">
                    {getPlayer(distribution.teamC[0])?.name} &amp; {getPlayer(distribution.teamC[1])?.name}
                  </div>
                </div>
              )}

              {/* Single Player D (Odd Player if 7 or 5 players) */}
              {distribution.singlePlayerD && (
                <div className="bg-[#0b1410] border-2 border-amber-500/50 p-2.5 rounded-xl relative overflow-hidden shadow-sm">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase text-amber-400 flex items-center gap-1">
                      🪑 Single Player (Odd)
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-amber-500/20 text-amber-300 rounded font-mono font-bold">
                      Next Up
                    </span>
                  </div>
                  <div className="font-black text-amber-300 text-xs truncate flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                    <span>{getPlayer(distribution.singlePlayerD)?.name} (Resting)</span>
                  </div>
                </div>
              )}

              {/* Team D (if 8 players) */}
              {distribution.teamD && (
                <div className="bg-[#0b1410] border border-purple-500/40 p-2.5 rounded-xl relative overflow-hidden">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-black uppercase text-purple-400 flex items-center gap-1">
                      🏸 Team D
                    </span>
                    <span className="text-[9px] px-1.5 py-0.2 bg-purple-500/20 text-purple-300 rounded font-mono font-bold">
                      Match 2
                    </span>
                  </div>
                  <div className="font-extrabold text-white text-xs truncate">
                    {getPlayer(distribution.teamD[0])?.name} &amp; {getPlayer(distribution.teamD[1])?.name}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Match Loading Bar */}
            <div className="pt-2 border-t border-court-800 space-y-2">
              <div className="flex items-center gap-2">
                {/* Button: Load Match 1 */}
                <button
                  type="button"
                  onClick={handleLoadMatch1}
                  className="flex-1 py-2 px-3 rounded-xl bg-court-800 hover:bg-court-750 border border-court-600 text-slate-200 hover:text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all min-h-[40px] active:scale-95"
                >
                  <Trophy className="w-3.5 h-3.5 text-gator-lime" />
                  <span>Load Match 1 (Team A vs Team B)</span>
                </button>

                {/* Button: Load Match 2 for 8 Players */}
                {distribution.teamD && (
                  <button
                    type="button"
                    onClick={handleLoadMatch2EightPlayers}
                    className="flex-1 py-2 px-3 rounded-xl bg-court-800 hover:bg-court-750 border border-court-600 text-slate-200 hover:text-white text-xs font-extrabold flex items-center justify-center gap-1.5 transition-all min-h-[40px] active:scale-95"
                  >
                    <Trophy className="w-3.5 h-3.5 text-purple-400" />
                    <span>Load Match 2 (Team C vs Team D)</span>
                  </button>
                )}
              </div>

              {/* 7-Player Odd Rule Quick Match 2 Loader */}
              {distribution.singlePlayerD && distribution.teamC && (
                <div className="bg-[#0b1410] border border-amber-500/30 p-2.5 rounded-xl">
                  <div className="flex items-center justify-between text-[11px] text-amber-300 font-bold mb-1.5">
                    <span>
                      Match 2: Team C vs (Odd Player {getPlayer(distribution.singlePlayerD)?.name} + 1 Loser)
                    </span>
                    <span className="text-[10px] text-slate-400 font-normal">Pick Loser to pair:</span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {/* Pair with Team B Slot 1 or Slot 2 */}
                    {[distribution.teamB[0], distribution.teamB[1], distribution.teamA[0], distribution.teamA[1]].slice(0, 4).map((pid) => (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => handleLoadOddMatch2(pid)}
                        className="p-1.5 rounded-lg bg-court-800 hover:bg-court-700 border border-court-700 text-[11px] font-bold text-slate-200 text-center hover:border-amber-400 transition-all truncate"
                      >
                        Pair with {getPlayer(pid)?.name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {validationError && (
        <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-medium flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0 text-red-400" />
          <span>{validationError}</span>
        </div>
      )}

      {/* 3. COURT VISUALIZER & MATCH INPUTS */}
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Active Match Banner */}
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-gator-lime flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            <span>Currently on Court: {activeMatchLabel}</span>
          </span>
          <button
            type="button"
            onClick={performShuffle}
            className="text-[11px] text-slate-400 hover:text-white flex items-center gap-1"
          >
            <Shuffle className="w-3 h-3" /> Quick Shuffle
          </button>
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

        {/* Stake Controls & Raised / Individual Stakes */}
        <div className="bg-[#111f1a] border border-court-700 rounded-xl p-3 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <Wine className="w-4 h-4 text-gator-lime" />
              <span className="text-xs font-bold text-white">Gatorade Stakes</span>
            </div>

            {/* Toggle Individual vs Uniform Stakes */}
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
            /* Uniform Stake Stepper */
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
            /* Individual Stakes per Matchup */
            <div className="space-y-2">
              {/* Slot 1 Matchup Stake */}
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

              {/* Slot 2 Matchup Stake */}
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

            {/* List of active side bets */}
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

            {/* Form to add a side bet */}
            {showAddSideBet && (
              <div className="bg-[#0b1410] p-3 rounded-xl border border-court-700 space-y-2 mt-2">
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">
                      Debtor (Payer)
                    </label>
                    <select
                      value={sideDebtor}
                      onChange={(e) => setSideDebtor(e.target.value)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-gator-orange min-h-[44px]"
                    >
                      <option value="">Select Debtor</option>
                      {[a1, a2, b1, b2].filter(Boolean).map((id) => (
                        <option key={id} value={id}>
                          {getPlayer(id)?.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 block mb-1">
                      Creditor (Receiver)
                    </label>
                    <select
                      value={sideCreditor}
                      onChange={(e) => setSideCreditor(e.target.value)}
                      className="w-full bg-[#111f1a] border border-court-600 rounded-lg p-2 text-xs text-gator-lime min-h-[44px]"
                    >
                      <option value="">Select Creditor</option>
                      {[a1, a2, b1, b2].filter(Boolean).map((id) => (
                        <option key={id} value={id} disabled={id === sideDebtor}>
                          {getPlayer(id)?.name}
                        </option>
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
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                Score (Team A)
              </label>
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
              <label className="block text-[10px] font-bold text-slate-400 mb-1">
                Score (Team B)
              </label>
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
              placeholder="Match notes (e.g. Deuce thriller at smash point)"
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
          <span>Record Match &amp; Generate Bets</span>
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

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import type { Player, BetMode, DebtRecord } from '../types';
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
  X
} from 'lucide-react';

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
  onAddPlayer?: (name: string) => boolean;
  onDeletePlayer?: (playerId: string) => boolean;
}

export const MatchSetup: React.FC<MatchSetupProps> = ({
  players,
  selectedSessionPlayerIds,
  onToggleSessionPlayer,
  onSelectAllSessionPlayers,
  onClearSessionPlayers,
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

  // Active court inputs: purely for the currently on court match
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

  // Resolved slot player names for dynamic matchup labels
  const a1Name = getPlayer(a1)?.name || 'Team A Slot 1';
  const a2Name = getPlayer(a2)?.name || 'Team A Slot 2';
  const b1Name = getPlayer(b1)?.name || 'Team B Slot 1';
  const b2Name = getPlayer(b2)?.name || 'Team B Slot 2';

  // Initialize court slots once if empty
  useEffect(() => {
    if (!a1 && !a2 && !b1 && !b2) {
      const pool = sessionPlayers.length >= 4 ? sessionPlayers : activePlayers;
      if (pool.length >= 4) {
        setA1(pool[0].id);
        setA2(pool[1].id);
        setB1(pool[2].id);
        setB2(pool[3].id);
      }
    }
  }, [sessionPlayers, activePlayers, a1, a2, b1, b2]);

  // Swap teams
  const handleSwapTeams = () => {
    setA1(b1);
    setA2(b2);
    setB1(a1);
    setB2(a2);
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

    // Reset scores & notes, KEEP the players currently on court
    setScoreA('');
    setScoreB('');
    setNotes('');
    setSideBets([]);
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* 1. Session Attendance Bar with Name Adder */}
      <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl p-3.5 mb-4 shadow-xl">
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
                className="flex items-center gap-1 text-orange-400 hover:text-orange-300 font-extrabold bg-[#1c1c26] hover:bg-[#252534] px-2.5 py-1 rounded-lg border border-orange-500/30 transition-all active:scale-95 shadow-sm"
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
          <form onSubmit={handleQuickAddSubmit} className="mb-3 p-2.5 rounded-xl bg-[#0d0d12] border border-orange-500/40 animate-in fade-in duration-150">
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
                className="flex-1 bg-[#181822] border border-[#2e2e40] rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500 min-h-[38px]"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-white font-extrabold text-xs shadow-md transition-all active:scale-95 min-h-[38px]"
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
                className="px-2.5 py-1.5 rounded-xl bg-[#1e1e28] text-zinc-400 hover:text-white text-xs min-h-[38px] transition-colors"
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
                className={`group relative inline-flex items-center rounded-xl transition-all shadow-sm ${
                  isSelected
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black shadow-orange-glow'
                    : 'bg-[#14141c] text-zinc-300 border border-[#2a2a38] hover:border-[#3b3b4f] hover:text-white'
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
        <div className="flex items-center justify-between px-1">
          <span className="text-sm font-extrabold text-white flex items-center gap-2">
            <Zap className="w-4 h-4 text-orange-400" />
            <span>Currently on Court</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSwapTeams}
              className="text-[11px] font-bold text-zinc-400 hover:text-orange-400 flex items-center gap-1 bg-[#121217] px-2.5 py-1 rounded-lg border border-[#2a2a38] transition-all active:scale-95"
              title="Swap Team A and Team B sides"
            >
              <ArrowRightLeft className="w-3 h-3" />
              <span>Swap Sides</span>
            </button>
            <span className="text-[10px] text-zinc-400 font-mono bg-[#181822] px-2 py-0.5 rounded border border-[#2a2a38]">
              {mode === 'strict_slots' ? 'Strict Slots' : 'Pool Mode'}
            </span>
          </div>
        </div>

        {/* Badminton Court Visualizer Container */}
        <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl p-4 shadow-2xl relative overflow-hidden court-pattern">
          {/* Court center line */}
          <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-[2px] bg-[#2a2a38] pointer-events-none" />

          <div className="grid grid-cols-2 gap-3 relative z-10">
            {/* TEAM A (Sky Blue Theme) */}
            <div className={`p-3.5 rounded-xl border transition-all ${
              winner === 'teamA' 
                ? 'bg-[#0f1f2e] border-sky-500 shadow-sky-glow' 
                : 'bg-[#0d0d12] border-[#22222e]'
            }`}>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-sky-400 flex items-center gap-1">
                  🏸 Team A
                </span>
                {winner === 'teamA' && (
                  <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-500 text-black">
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
                <select
                  aria-label="Team A Slot 1 Player"
                  value={a1}
                  onChange={(e) => setA1(e.target.value)}
                  className="w-full bg-[#181822] border border-[#2a2a38] rounded-lg px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-sky-500 transition-colors min-h-[44px]"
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
                <label className="block text-[11px] font-bold text-zinc-300 mb-1 flex items-center justify-between">
                  <span>Slot 2</span>
                  {mode === 'strict_slots' && (
                    <span className="text-[10px] text-sky-400 font-mono truncate ml-1 max-w-[140px]" title={`vs ${b2Name}`}>
                      vs {b2Name} ({useIndividualStakes ? slot2Stake : baseStake} 🍾)
                    </span>
                  )}
                </label>
                <select
                  aria-label="Team A Slot 2 Player"
                  value={a2}
                  onChange={(e) => setA2(e.target.value)}
                  className="w-full bg-[#181822] border border-[#2a2a38] rounded-lg px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-sky-500 transition-colors min-h-[44px]"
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

            {/* TEAM B (Sunset Orange Theme) */}
            <div className={`p-3.5 rounded-xl border transition-all ${
              winner === 'teamB' 
                ? 'bg-[#29160d] border-orange-500 shadow-orange-glow' 
                : 'bg-[#0d0d12] border-[#22222e]'
            }`}>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-orange-400 flex items-center gap-1">
                  🏸 Team B
                </span>
                {winner === 'teamB' && (
                  <span className="text-[10px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-orange-500 text-black">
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
                <select
                  aria-label="Team B Slot 1 Player"
                  value={b1}
                  onChange={(e) => setB1(e.target.value)}
                  className="w-full bg-[#181822] border border-[#2a2a38] rounded-lg px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-orange-500 transition-colors min-h-[44px]"
                >
                  <option value="" disabled>Select Player</option>
                  {activePlayers.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === b2 || p.id === a1 || p.id === a2}>
                      {p.name} {p.id === b2 || p.id === a1 || p.id === a2 ? '(selected)' : ''}
                    </option>
                  ))}
                </select>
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
                <select
                  aria-label="Team B Slot 2 Player"
                  value={b2}
                  onChange={(e) => setB2(e.target.value)}
                  className="w-full bg-[#181822] border border-[#2a2a38] rounded-lg px-2.5 py-2 text-xs font-bold text-white focus:outline-none focus:border-orange-500 transition-colors min-h-[44px]"
                >
                  <option value="" disabled>Select Player</option>
                  {activePlayers.map((p) => (
                    <option key={p.id} value={p.id} disabled={p.id === b1 || p.id === a1 || p.id === a2}>
                      {p.name} {p.id === b1 || p.id === a1 || p.id === a2 ? '(selected)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Stakes Configuration Card */}
        <div className="bg-[#121217] border border-[#2a2a38] rounded-xl p-3.5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Wine className="w-4 h-4 text-orange-400" />
              <span>Gatorade Stakes</span>
            </div>

            {/* Segmented button toggle for Unified Stake vs Custom Bets */}
            <div className="flex items-center gap-1 bg-[#0d0d12] p-1 rounded-xl border border-[#22222e]">
              <button
                type="button"
                onClick={() => setUseIndividualStakes(false)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[34px] ${
                  !useIndividualStakes
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-orange-glow font-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Unified Stake
              </button>
              <button
                type="button"
                onClick={() => setUseIndividualStakes(true)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all min-h-[34px] flex items-center gap-1 ${
                  useIndividualStakes
                    ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white shadow-purple-glow font-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span>Custom Bets</span>
              </button>
            </div>
          </div>

          {!useIndividualStakes ? (
            <div className="flex items-center justify-between bg-[#0d0d12] p-2.5 rounded-lg border border-[#22222e]">
              <span className="text-xs text-zinc-300">Base Stake / Matchup</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBaseStake((prev) => Math.max(1, prev - 1))}
                  className="w-8 h-8 rounded-lg bg-[#181822] hover:bg-[#252534] border border-[#2a2a38] text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px] transition-all"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center font-black text-sm text-orange-400">
                  {baseStake} 🍾
                </span>
                <button
                  type="button"
                  onClick={() => setBaseStake((prev) => Math.min(10, prev + 1))}
                  className="w-8 h-8 rounded-lg bg-[#181822] hover:bg-[#252534] border border-[#2a2a38] text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px] transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between bg-[#0d0d12] p-2.5 rounded-lg border border-[#22222e]">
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
                    className="w-8 h-8 rounded-lg bg-[#181822] hover:bg-[#252534] border border-[#2a2a38] text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px]"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-black text-sm text-sky-400">
                    {slot1Stake} 🍾
                  </span>
                  <button
                    type="button"
                    onClick={() => setSlot1Stake((prev) => Math.min(10, prev + 1))}
                    className="w-8 h-8 rounded-lg bg-[#181822] hover:bg-[#252534] border border-[#2a2a38] text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between bg-[#0d0d12] p-2.5 rounded-lg border border-[#22222e]">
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
                    className="w-8 h-8 rounded-lg bg-[#181822] hover:bg-[#252534] border border-[#2a2a38] text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px]"
                  >
                    -
                  </button>
                  <span className="w-8 text-center font-black text-sm text-orange-400">
                    {slot2Stake} 🍾
                  </span>
                  <button
                    type="button"
                    onClick={() => setSlot2Stake((prev) => Math.min(10, prev + 1))}
                    className="w-8 h-8 rounded-lg bg-[#181822] hover:bg-[#252534] border border-[#2a2a38] text-white font-black flex items-center justify-center min-h-[40px] min-w-[40px]"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bet Mode Selector */}
          <div className="pt-2 border-t border-[#22222e]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold text-zinc-300 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-orange-400" />
                Betting Mode
              </span>
              <span className="text-[10px] text-zinc-400 font-mono">
                {mode === 'strict_slots' ? 'Strict Slot-to-Slot' : 'Pool Mode'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 bg-[#0d0d12] p-1 rounded-lg border border-[#22222e]">
              <button
                type="button"
                onClick={() => setMode('strict_slots')}
                className={`py-2 px-2 rounded-md text-[11px] font-bold transition-all min-h-[40px] flex items-center justify-center ${
                  mode === 'strict_slots'
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm font-extrabold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Strict Slot-to-Slot
              </button>
              <button
                type="button"
                onClick={() => setMode('pool')}
                className={`py-2 px-2 rounded-md text-[11px] font-bold transition-all min-h-[40px] flex items-center justify-center ${
                  mode === 'pool'
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-sm font-extrabold'
                    : 'text-zinc-400 hover:text-white'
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
        <div className="bg-[#121217] border border-[#2a2a38] rounded-xl p-3 space-y-2.5">
          <div className="flex items-center gap-3">
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-zinc-400 mb-1">Score (Team A)</label>
              <input
                type="number"
                min="0"
                max="99"
                value={scoreA}
                onChange={(e) => setScoreA(e.target.value)}
                placeholder="21"
                className="w-full bg-[#0d0d12] border border-[#2a2a38] rounded-lg px-3 py-2 text-xs font-bold text-white text-center focus:outline-none focus:border-sky-500 min-h-[44px]"
              />
            </div>
            <span className="text-zinc-600 font-bold mt-4">:</span>
            <div className="flex-1">
              <label className="block text-[10px] font-bold text-zinc-400 mb-1">Score (Team B)</label>
              <input
                type="number"
                min="0"
                max="99"
                value={scoreB}
                onChange={(e) => setScoreB(e.target.value)}
                placeholder="18"
                className="w-full bg-[#0d0d12] border border-[#2a2a38] rounded-lg px-3 py-2 text-xs font-bold text-white text-center focus:outline-none focus:border-orange-500 min-h-[44px]"
              />
            </div>
          </div>

          <div>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Match notes (e.g. Final decider smash point)"
              className="w-full bg-[#0d0d12] border border-[#2a2a38] rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-zinc-500 min-h-[44px]"
            />
          </div>
        </div>

        {/* Winner Selector Buttons */}
        <div>
          <label className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2">
            Select Winning Team
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setWinner('teamA')}
              className={`py-3.5 px-4 rounded-xl border text-sm font-extrabold flex items-center justify-center gap-2 transition-all min-h-[50px] active:scale-95 ${
                winner === 'teamA'
                  ? 'bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 text-white border-cyan-400 shadow-cyan-glow font-black'
                  : 'bg-[#121217] border-[#2a2a38] text-zinc-300 hover:border-cyan-500/50 hover:text-white'
              }`}
            >
              <Trophy className="w-5 h-5 stroke-[2.5] text-cyan-300" />
              <span>Team A Won 🏆</span>
            </button>

            <button
              type="button"
              onClick={() => setWinner('teamB')}
              className={`py-3.5 px-4 rounded-xl border text-sm font-extrabold flex items-center justify-center gap-2 transition-all min-h-[50px] active:scale-95 ${
                winner === 'teamB'
                  ? 'bg-gradient-to-r from-orange-500 via-amber-500 to-orange-600 text-white border-orange-400 shadow-orange-glow font-black'
                  : 'bg-[#121217] border-[#2a2a38] text-zinc-300 hover:border-orange-500/50 hover:text-white'
              }`}
            >
              <Trophy className="w-5 h-5 stroke-[2.5] text-amber-300" />
              <span>Team B Won 🏆</span>
            </button>
          </div>
        </div>

        {/* Submit Match Button */}
        <button
          type="submit"
          className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-rose-500 text-white font-black text-sm uppercase tracking-wider shadow-orange-glow hover:shadow-[0_0_35px_rgba(249,115,22,0.6)] hover:brightness-110 active:scale-98 transition-all flex items-center justify-center gap-2.5 min-h-[54px]"
        >
          <Zap className="w-5 h-5 stroke-[3] text-yellow-300" />
          <span>Record Match Result &amp; Update Ledger 🏸</span>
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

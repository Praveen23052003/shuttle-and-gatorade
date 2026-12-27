import React, { useState, useMemo, useRef, useEffect } from 'react';
import type { Player } from '../types';
import { Dices, RefreshCw, Sparkles, Clock, Trophy, Users } from 'lucide-react';

type TeamCount = 2 | 3 | 4;

interface QuickTossCardProps {
  players: Player[];
}

interface TossResult {
  teamCount: TeamCount;
  selected: Player[];
  waiting: Player[];
}

/** Unbiased random integer in [0, max) backed by crypto.getRandomValues */
function secureRandomInt(max: number): number {
  if (max <= 1) return 0;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    let rand: number;
    do {
      window.crypto.getRandomValues(arr);
      rand = arr[0];
    } while (rand >= limit);
    return rand % max;
  }
  return Math.floor(Math.random() * max);
}

/** Unbiased cryptographic Fisher-Yates shuffle */
function cryptoShuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const SLOT_COLORS = [
  'border-cyan-500/40 focus:border-cyan-400',
  'border-orange-500/40 focus:border-orange-400',
  'border-purple-500/40 focus:border-purple-400',
  'border-emerald-500/40 focus:border-emerald-400',
];

const SLOT_BADGE_COLORS = [
  'bg-cyan-500/15 text-cyan-300 border-cyan-500/35',
  'bg-orange-500/15 text-orange-300 border-orange-500/35',
  'bg-purple-500/15 text-purple-300 border-purple-500/35',
  'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
];

export const QuickTossCard: React.FC<QuickTossCardProps> = ({ players }) => {
  const activePlayers = useMemo(
    () => players.filter((p) => !p.archived),
    [players]
  );

  const [teamCount, setTeamCount] = useState<TeamCount>(4);
  const [slotIds, setSlotIds] = useState<string[]>(['', '', '', '']);
  const [isTossing, setIsTossing] = useState<boolean>(false);
  const [rollingLabel, setRollingLabel] = useState<string>('');
  const [result, setResult] = useState<TossResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);
  const intervalRef = useRef<number | null>(null);

  const clearTimers = () => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  // Keep selections valid when players are deleted/archived, without overwriting manual picks
  const visibleSlotIds = useMemo(() => {
    const activeSet = new Set(activePlayers.map((p) => p.id));
    return Array.from({ length: teamCount }, (_, i) => {
      const current = slotIds[i] || '';
      return activeSet.has(current) ? current : '';
    });
  }, [activePlayers, slotIds, teamCount]);

  const selectedPlayers = useMemo(() => {
    const map = new Map(activePlayers.map((p) => [p.id, p]));
    return visibleSlotIds
      .map((id) => map.get(id))
      .filter((p): p is Player => Boolean(p));
  }, [activePlayers, visibleSlotIds]);

  const hasAllSlotsFilled = visibleSlotIds.every((id) => id !== '');
  const hasDuplicates = new Set(visibleSlotIds.filter(Boolean)).size !== visibleSlotIds.filter(Boolean).length;
  const canToss = !isTossing && hasAllSlotsFilled && !hasDuplicates;

  const handleChangeTeamCount = (nextCount: TeamCount) => {
    if (nextCount === teamCount) return;
    clearTimers();
    setIsTossing(false);
    setRollingLabel('');
    setTeamCount(nextCount);
    setResult(null);
    setErrorMsg(null);
  };

  const handleSelectSlot = (index: number, playerId: string) => {
    setSlotIds((prev) => {
      const next = [...prev];
      next[index] = playerId;
      return next;
    });
    setResult(null);
    setErrorMsg(null);
  };

  const handleQuickFill = () => {
    const picked = activePlayers.slice(0, teamCount).map((p) => p.id);
    setSlotIds((prev) => {
      const next = [...prev];
      for (let i = 0; i < teamCount; i++) {
        next[i] = picked[i] || '';
      }
      return next;
    });
    setResult(null);
    setErrorMsg(null);
  };

  const handleClearSlots = () => {
    clearTimers();
    setIsTossing(false);
    setRollingLabel('');
    setSlotIds((prev) => {
      const next = [...prev];
      for (let i = 0; i < teamCount; i++) {
        next[i] = '';
      }
      return next;
    });
    setResult(null);
    setErrorMsg(null);
  };

  const handleToss = () => {
    if (!hasAllSlotsFilled) {
      setErrorMsg(`Please pick all ${teamCount} players/teams before tossing.`);
      return;
    }
    if (hasDuplicates) {
      setErrorMsg('Each slot must be a different player/team.');
      return;
    }

    clearTimers();
    setErrorMsg(null);
    setResult(null);
    setIsTossing(true);

    const pool = [...selectedPlayers];
    const pickCount = teamCount === 2 ? 1 : 2;

    const previewLabel = () => {
      const sample = cryptoShuffle(pool).slice(0, pickCount);
      return sample.map((p) => p.name).join(' vs ');
    };

    setRollingLabel(previewLabel());
    intervalRef.current = window.setInterval(() => {
      setRollingLabel(previewLabel());
    }, 90);

    timerRef.current = window.setTimeout(() => {
      clearTimers();
      const shuffled = cryptoShuffle(pool);
      setResult({
        teamCount,
        selected: shuffled.slice(0, pickCount),
        waiting: shuffled.slice(pickCount),
      });
      setRollingLabel('');
      setIsTossing(false);
    }, 800);
  };

  return (
    <div className="tide-card border border-amber-400/35 rounded-2xl p-4 mt-4 shadow-[0_0_24px_rgba(251,191,36,0.08)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 mb-3 pb-2.5 border-b border-[#22222e]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-black shadow-gold-glow shrink-0">
            <Dices className="w-4 h-4 stroke-[2.5]" />
          </div>
          <div>
            <h2 className="text-sm font-black text-white tracking-tight">
              First Match Toss
            </h2>
            <p className="text-[11px] text-zinc-400">
              {teamCount === 2
                ? 'Pick 2 people — toss chooses 1 to play'
                : `Pick ${teamCount} team leads — toss chooses 2 teams for court`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] shrink-0">
          <button
            type="button"
            onClick={handleQuickFill}
            disabled={activePlayers.length < teamCount}
            className="text-amber-300 hover:text-amber-200 disabled:text-zinc-600 font-bold"
            title="Auto-fill from active roster"
          >
            Auto-fill
          </button>
          <span className="text-zinc-600">|</span>
          <button
            type="button"
            onClick={handleClearSlots}
            className="text-zinc-400 hover:text-white font-semibold"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Team Count Selector: 2 / 3 / 4 */}
      <div className="mb-3.5">
        <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1">
          <Users className="w-3 h-3 text-amber-400" />
          <span>Number of Teams / People</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {([2, 3, 4] as TeamCount[]).map((count) => {
            const active = teamCount === count;
            return (
              <button
                key={count}
                type="button"
                onClick={() => handleChangeTeamCount(count)}
                className={`py-2.5 px-2 rounded-xl text-xs font-black transition-all min-h-[44px] border active:scale-95 ${
                  active
                    ? 'bg-gradient-to-r from-amber-400 to-orange-500 text-black border-amber-300 shadow-gold-glow'
                    : 'bg-[#12121a] text-zinc-300 border-[#2a2a38] hover:border-[#3c3c52] hover:text-white'
                }`}
              >
                {count === 2 ? '2 People' : `${count} Teams`}
              </button>
            );
          })}
        </div>
      </div>

      {/* Manual Player / Team Lead Dropdowns */}
      <div className={`grid gap-2.5 mb-3.5 ${teamCount === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
        {Array.from({ length: teamCount }, (_, i) => {
          const currentVal = visibleSlotIds[i];
          const usedElsewhere = new Set(
            visibleSlotIds.filter((id, idx) => idx !== i && id !== '')
          );
          const label = teamCount === 2 ? `Player ${i + 1}` : `Team ${i + 1}`;

          return (
            <div key={i} className="space-y-1">
              <label
                htmlFor={`quick-toss-slot-${i}`}
                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase tracking-wider ${SLOT_BADGE_COLORS[i]}`}
              >
                {label}
              </label>
              <select
                id={`quick-toss-slot-${i}`}
                value={currentVal}
                onChange={(e) => handleSelectSlot(i, e.target.value)}
                className={`w-full bg-[#0e0e14] border ${SLOT_COLORS[i]} rounded-xl px-2.5 py-2 text-xs font-bold text-white focus:outline-none min-h-[44px] transition-colors`}
              >
                <option value="" className="bg-[#0e0e14] text-zinc-400">
                  Select name...
                </option>
                {activePlayers.map((p) => {
                  const disabled = usedElsewhere.has(p.id);
                  return (
                    <option
                      key={p.id}
                      value={p.id}
                      disabled={disabled}
                      className="bg-[#0e0e14] text-white"
                    >
                      {p.name}
                      {disabled ? ' (picked)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          );
        })}
      </div>

      {activePlayers.length < teamCount && (
        <p className="text-[11px] text-amber-300/90 mb-3 bg-amber-500/10 border border-amber-500/25 rounded-xl px-3 py-2">
          Add at least {teamCount} players in the roster above to toss {teamCount === 2 ? '2 people' : `${teamCount} teams`}.
        </p>
      )}

      {errorMsg && (
        <p className="text-[11px] text-rose-300 mb-3 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2 font-semibold">
          {errorMsg}
        </p>
      )}

      {/* Toss Button */}
      <button
        type="button"
        onClick={handleToss}
        disabled={!canToss}
        className={`w-full py-3 px-4 rounded-xl font-black text-sm transition-all min-h-[48px] flex items-center justify-center gap-2 active:scale-[0.98] ${
          canToss
            ? 'bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-black hover:brightness-110 shadow-gold-glow'
            : 'bg-[#181822] text-zinc-500 border border-[#2a2a38] cursor-not-allowed'
        }`}
      >
        <RefreshCw className={`w-4 h-4 stroke-[2.5] ${isTossing ? 'animate-spin' : ''}`} />
        <span>
          {isTossing
            ? 'Tossing...'
            : result
              ? 'Toss Again'
              : teamCount === 2
                ? 'Toss (Pick 1 of 2)'
                : `Toss (Pick 2 of ${teamCount} Teams)`}
        </span>
      </button>

      {/* Rolling Animation State */}
      {isTossing && (
        <div className="mt-3.5 p-4 rounded-xl bg-[#0c0c12] border border-amber-400/40 text-center animate-pulse">
          <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300 mb-1">
            Flipping Coin...
          </div>
          <div className="text-base font-black text-white tracking-wide">
            {rollingLabel}
          </div>
        </div>
      )}

      {/* Toss Result Card */}
      {result && !isTossing && (
        <div className="mt-3.5 p-4 rounded-xl bg-gradient-to-b from-amber-500/15 via-[#101018] to-[#0b0b11] border border-amber-400/50 shadow-[0_0_24px_rgba(251,191,36,0.16)] text-center animate-in fade-in duration-200">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-wider mb-2">
            {result.teamCount === 2 ? (
              <>
                <Trophy className="w-3 h-3" />
                <span>Toss Winner</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3" />
                <span>1st Match on Court</span>
              </>
            )}
          </div>

          {result.teamCount === 2 ? (
            <>
              <div className="text-xl font-black text-white tracking-tight">
                {result.selected[0].name}
              </div>
              <p className="text-xs text-amber-200/80 mt-0.5 font-semibold">
                Won the toss — plays first!
              </p>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 relative items-center mt-1">
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 border border-amber-200 flex items-center justify-center text-[10px] font-black text-black shadow-gold-glow">
                VS
              </div>
              <div className="bg-cyan-950/35 border border-cyan-400/40 rounded-xl py-3 px-2">
                <div className="text-[9px] font-extrabold uppercase tracking-wider text-cyan-300 mb-0.5">
                  Team A
                </div>
                <div className="text-sm font-black text-white truncate">
                  {result.selected[0].name}
                </div>
              </div>
              <div className="bg-orange-950/35 border border-orange-400/40 rounded-xl py-3 px-2">
                <div className="text-[9px] font-extrabold uppercase tracking-wider text-orange-300 mb-0.5">
                  Team B
                </div>
                <div className="text-sm font-black text-white truncate">
                  {result.selected[1].name}
                </div>
              </div>
            </div>
          )}

          {result.waiting.length > 0 && (
            <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-center gap-1.5 text-[11px] text-zinc-300">
              <Clock className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span>
                <span className="text-zinc-400 font-semibold">
                  {result.teamCount === 2 ? 'Other: ' : 'Waiting Next: '}
                </span>
                <span className="font-bold text-white">
                  {result.waiting.map((p) => p.name).join(' • ')}
                </span>
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

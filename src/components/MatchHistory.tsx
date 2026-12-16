import React, { useState } from 'react';
import type { Match, Player } from '../types';
import { RotateCcw, AlertTriangle, Swords, Trash2, Sparkles } from 'lucide-react';

const STANDARD_DEBT_REASONS = new Set([
  'Slot 1 Matchup Bet',
  'Slot 2 Matchup Bet',
  'Pool Mode Bet (S1)',
  'Pool Mode Bet (S2)',
]);

function isCustomReason(reason?: string): boolean {
  return Boolean(reason && reason.trim().length > 0 && !STANDARD_DEBT_REASONS.has(reason));
}

function isCustomBetMatch(match: Match): boolean {
  if (match.hasCustomBets || match.isManualAdjustment) return true;
  if (match.slot1Stake !== undefined && match.slot2Stake !== undefined && match.slot1Stake !== match.slot2Stake) {
    return true;
  }
  if (match.slot1Stake !== undefined && match.slot1Stake !== match.stake) return true;
  if (match.slot2Stake !== undefined && match.slot2Stake !== match.stake) return true;
  if (match.debtsGenerated.some((d) => isCustomReason(d.reason))) return true;
  return false;
}

interface MatchHistoryProps {
  matches: Match[];
  players: Player[];
  onUndoLastMatch: () => void;
  onDeleteMatch: (matchId: string) => void;
}

export const MatchHistory: React.FC<MatchHistoryProps> = ({
  matches,
  players,
  onUndoLastMatch,
  onDeleteMatch,
}) => {
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);
  const [matchToDelete, setMatchToDelete] = useState<Match | null>(null);
  const playerMap = new Map(players.map((p) => [p.id, p.name]));

  const reversedMatches = [...matches].reverse();

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Match History</span>
          </h1>
          <p className="text-xs text-slate-400">
            Chronological log of matches &amp; generated bets
          </p>
        </div>

        {matches.length > 0 && (
          <button
            type="button"
            onClick={() => setShowUndoConfirm(true)}
            className="glass-gloss flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-amber-300 hover:text-amber-200 text-xs font-bold transition-all min-h-[44px] active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Undo Last Match</span>
          </button>
        )}
      </div>

      {/* Undo Confirmation Modal */}
      {showUndoConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-extrabold text-white mb-1">
              Undo Most Recent Match?
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              This will remove the last recorded match and automatically reverse its generated debts. Outstanding balances will recalculate instantly.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowUndoConfirm(false)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-[#2a2a38] text-zinc-300 font-semibold text-xs hover:bg-[#181822] transition-colors min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUndoConfirm(false);
                  onUndoLastMatch();
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-black text-xs transition-all min-h-[44px]"
              >
                Yes, Undo Match
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Specific Match Confirmation Modal */}
      {matchToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#121217] border border-red-500/40 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <div className="w-12 h-12 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 flex items-center justify-center mb-3">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="text-base font-extrabold text-white mb-1">
              Delete This Match Record?
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              This will remove this specific match record from history. All player balances, wins, and debts will automatically recalculate.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMatchToDelete(null)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-[#2a2a38] text-zinc-300 font-semibold text-xs hover:bg-[#181822] transition-colors min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteMatch(matchToDelete.id);
                  setMatchToDelete(null);
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-red-600 hover:bg-red-500 text-white font-black text-xs transition-all min-h-[44px] shadow-sm"
              >
                Yes, Delete Match
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Match Cards */}
      {reversedMatches.length === 0 ? (
        <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl p-8 text-center my-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-[#181822] text-zinc-400 flex items-center justify-center mx-auto mb-3">
            <Swords className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-white mb-1">No Matches Played Yet</h3>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto">
            Head to the Play tab, select 4 players, pick a stake, and record your first badminton showdown!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reversedMatches.map((match, idx) => {
            const matchIndex = matches.length - idx;
            const a1 = playerMap.get(match.teamA.slot1PlayerId) || 'Slot 1';
            const a2 = playerMap.get(match.teamA.slot2PlayerId) || 'Slot 2';
            const b1 = playerMap.get(match.teamB.slot1PlayerId) || 'Slot 1';
            const b2 = playerMap.get(match.teamB.slot2PlayerId) || 'Slot 2';

            const aWon = match.winner === 'teamA';
            const customBetMatch = isCustomBetMatch(match);
            const hasSplitStakes =
              match.slot1Stake !== undefined &&
              match.slot2Stake !== undefined &&
              match.slot1Stake !== match.slot2Stake;
            const timeStr = new Date(match.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            const dateStr = new Date(match.timestamp).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
            });

            return (
              <div
                key={match.id}
                className={`rounded-2xl p-4 shadow-xl border transition-all ${
                  customBetMatch
                    ? 'backdrop-blur-xl bg-gradient-to-br from-purple-950/55 via-[#151221]/75 to-indigo-950/45 border-purple-400/60 shadow-[0_0_24px_rgba(168,85,247,0.22)]'
                    : 'glass-panel border-white/15'
                }`}
              >
                {/* Top header row */}
                <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-zinc-400 mb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-zinc-300 font-bold">
                      Match #{matchIndex} • {dateStr} at {timeStr}
                    </span>
                    {customBetMatch && (
                      <span
                        data-testid="custom-bet-badge"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white text-[10px] font-black uppercase tracking-wider shadow-purple-glow"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Custom Bets</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-[#181822] border border-[#2a2a38] text-[10px] text-zinc-300 font-medium">
                      {match.mode === 'strict_slots' ? 'Slot-to-Slot' : 'Pool Mode'}
                    </span>
                    {hasSplitStakes ? (
                      <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-400/40 text-[10px] text-purple-200 font-bold">
                        S1: {match.slot1Stake} 🍾 • S2: {match.slot2Stake} 🍾
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded bg-orange-500/15 border border-orange-500/30 text-[10px] text-orange-400 font-bold">
                        {match.slot1Stake ?? match.stake} 🍾 Stake
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setMatchToDelete(match)}
                      className="p-1 rounded-lg bg-red-950/40 hover:bg-red-900/60 border border-red-500/30 text-red-400 hover:text-red-300 transition-all ml-1 min-w-[28px] min-h-[28px] flex items-center justify-center active:scale-90"
                      title="Delete this match record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Teams vs block */}
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {/* Team A */}
                  <div
                    className={`p-2.5 rounded-xl border ${
                      aWon
                        ? 'bg-sky-500/10 border-sky-500/50 text-white'
                        : 'bg-[#0d0d12] border-[#22222e] text-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-sky-400">
                        Team A {aWon ? '🏆 WON' : ''}
                      </span>
                      {match.scoreA !== undefined && (
                        <span className="font-mono font-black text-sm text-white">
                          {match.scoreA}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-zinc-200">
                      <div className="truncate">
                        <span className="text-[10px] text-zinc-400 mr-1">S1:</span>
                        {a1}
                      </div>
                      <div className="truncate">
                        <span className="text-[10px] text-zinc-400 mr-1">S2:</span>
                        {a2}
                      </div>
                    </div>
                  </div>

                  {/* Team B */}
                  <div
                    className={`p-2.5 rounded-xl border ${
                      !aWon
                        ? 'bg-orange-500/10 border-orange-500/50 text-white'
                        : 'bg-[#0d0d12] border-[#22222e] text-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-orange-400">
                        Team B {!aWon ? '🏆 WON' : ''}
                      </span>
                      {match.scoreB !== undefined && (
                        <span className="font-mono font-black text-sm text-white">
                          {match.scoreB}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-zinc-200">
                      <div className="truncate">
                        <span className="text-[10px] text-zinc-400 mr-1">S1:</span>
                        {b1}
                      </div>
                      <div className="truncate">
                        <span className="text-[10px] text-zinc-400 mr-1">S2:</span>
                        {b2}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Debts generated */}
                <div className="bg-[#0d0d12] border border-[#22222e] rounded-xl p-2.5 text-xs">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block mb-1">
                    Debts Generated
                  </span>
                  <div className="space-y-1">
                    {match.debtsGenerated.map((d, dIdx) => {
                      const debtor = playerMap.get(d.debtorId) || d.debtorId;
                      const creditor = playerMap.get(d.creditorId) || d.creditorId;
                      return (
                        <div
                          key={dIdx}
                          className="flex items-center justify-between text-zinc-300 font-medium gap-2"
                        >
                          <span className="text-orange-400 font-bold">{debtor}</span>
                          <span className="text-zinc-500 text-[10px]">owes</span>
                          <span className="text-sky-400 font-bold">{creditor}</span>
                          {isCustomReason(d.reason) && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 truncate max-w-[120px]">
                              {d.reason}
                            </span>
                          )}
                          <span className="font-mono font-bold text-white ml-auto">
                            {d.amount} 🍾
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {match.notes && (
                  <p className="mt-2 text-xs text-slate-400 italic">
                    &quot;{match.notes}&quot;
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

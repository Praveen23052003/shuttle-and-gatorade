import React, { useState } from 'react';
import type { Match, Player } from '../types';
import { RotateCcw, AlertTriangle, Swords, Trash2 } from 'lucide-react';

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
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-court-800 hover:bg-court-750 border border-court-600 text-amber-400 hover:text-amber-300 text-xs font-bold transition-all min-h-[44px] active:scale-95"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Undo Last Match</span>
          </button>
        )}
      </div>

      {/* Undo Confirmation Modal */}
      {showUndoConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111f1a] border border-court-600 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center mb-3">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-base font-extrabold text-white mb-1">
              Undo Most Recent Match?
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              This will remove the last recorded match and automatically reverse its generated debts. Outstanding balances will recalculate instantly.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowUndoConfirm(false)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-court-600 text-slate-300 font-semibold text-xs hover:bg-court-800 transition-colors min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowUndoConfirm(false);
                  onUndoLastMatch();
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-amber-500 text-black font-black text-xs hover:bg-amber-400 transition-all min-h-[44px]"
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
          <div className="bg-[#111f1a] border border-red-500/50 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <div className="w-12 h-12 rounded-xl bg-red-500/20 border border-red-500/40 text-red-400 flex items-center justify-center mb-3">
              <Trash2 className="w-6 h-6" />
            </div>

            <h3 className="text-base font-extrabold text-white mb-1">
              Delete This Match Record?
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              This will remove this specific match record from history. All player balances, wins, and debts will automatically recalculate.
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMatchToDelete(null)}
                className="flex-1 py-2.5 px-3 rounded-xl border border-court-600 text-slate-300 font-semibold text-xs hover:bg-court-800 transition-colors min-h-[44px]"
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
        <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-8 text-center my-6">
          <div className="w-16 h-16 rounded-2xl bg-court-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Swords className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-white mb-1">No Matches Played Yet</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto">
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
                className="bg-[#111f1a] border border-court-700 rounded-2xl p-4 shadow-lg"
              >
                {/* Top header row */}
                <div className="flex items-center justify-between text-xs text-slate-400 mb-2.5">
                  <span className="font-mono text-slate-400 font-bold">
                    Match #{matchIndex} • {dateStr} at {timeStr}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-court-800 border border-court-700 text-[10px] text-slate-300 font-medium">
                      {match.mode === 'strict_slots' ? 'Slot-to-Slot' : 'Pool Mode'}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-court-800 border border-court-700 text-[10px] text-gator-lime font-bold">
                      {match.stake} 🍾 Stake
                    </span>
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
                        ? 'bg-gator-lime/10 border-gator-lime/50 text-white'
                        : 'bg-court-900 border-court-750 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-gator-lime">
                        Team A {aWon ? '🏆 WON' : ''}
                      </span>
                      {match.scoreA !== undefined && (
                        <span className="font-mono font-black text-sm text-white">
                          {match.scoreA}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-200">
                      <div className="truncate">
                        <span className="text-[10px] text-slate-400 mr-1">S1:</span>
                        {a1}
                      </div>
                      <div className="truncate">
                        <span className="text-[10px] text-slate-400 mr-1">S2:</span>
                        {a2}
                      </div>
                    </div>
                  </div>

                  {/* Team B */}
                  <div
                    className={`p-2.5 rounded-xl border ${
                      !aWon
                        ? 'bg-gator-orange/10 border-gator-orange/50 text-white'
                        : 'bg-court-900 border-court-750 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider text-gator-orange">
                        Team B {!aWon ? '🏆 WON' : ''}
                      </span>
                      {match.scoreB !== undefined && (
                        <span className="font-mono font-black text-sm text-white">
                          {match.scoreB}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-bold text-slate-200">
                      <div className="truncate">
                        <span className="text-[10px] text-slate-400 mr-1">S1:</span>
                        {b1}
                      </div>
                      <div className="truncate">
                        <span className="text-[10px] text-slate-400 mr-1">S2:</span>
                        {b2}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Debts generated */}
                <div className="bg-[#0b1410] border border-court-750 rounded-xl p-2.5 text-xs">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Debts Generated
                  </span>
                  <div className="space-y-1">
                    {match.debtsGenerated.map((d, dIdx) => {
                      const debtor = playerMap.get(d.debtorId) || d.debtorId;
                      const creditor = playerMap.get(d.creditorId) || d.creditorId;
                      return (
                        <div
                          key={dIdx}
                          className="flex items-center justify-between text-slate-300 font-medium"
                        >
                          <span className="text-gator-orange font-bold">{debtor}</span>
                          <span className="text-slate-400 text-[10px]">owes</span>
                          <span className="text-gator-lime font-bold">{creditor}</span>
                          <span className="font-mono font-bold text-white">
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

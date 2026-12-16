import React, { useState } from 'react';
import type { Player, PlayerStats } from '../types';
import { 
  Trophy, 
  UserPlus, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Percent, 
  Archive, 
  AlertCircle 
} from 'lucide-react';

interface LeaderboardProps {
  playerStats: PlayerStats[];
  players: Player[];
  onAddPlayer: (name: string) => boolean;
  onArchivePlayer: (playerId: string) => boolean;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  playerStats,
  players,
  onAddPlayer,
  onArchivePlayer,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  // Only show active (non-archived) players on Standings
  const visibleStats = playerStats.filter((stat) => {
    const playerObj = players.find((p) => p.id === stat.playerId);
    return !playerObj?.archived;
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newPlayerName.trim();
    if (!name) {
      setAddError('Player name cannot be empty.');
      return;
    }

    const success = onAddPlayer(name);
    if (!success) {
      setAddError('A player with this name already exists.');
      return;
    }

    setNewPlayerName('');
    setAddError(null);
    setShowAddModal(false);
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Standings &amp; Rankings</span>
          </h1>
          <p className="text-xs text-slate-400">
            Ranked by Gatorade stakes won • Net balances &amp; win rates
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAddError(null);
            setShowAddModal(true);
          }}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-white font-black text-xs shadow-orange-glow transition-all active:scale-95 min-h-[44px]"
        >
          <UserPlus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Player</span>
        </button>
      </div>

      {/* STATS CARDS */}
      <div className="space-y-3">
        {visibleStats.map((stat, idx) => {
          const isPositive = stat.netBalance > 0;
          const isNegative = stat.netBalance < 0;
          const canArchive = stat.toGive === 0 && stat.toReceive === 0 && stat.netBalance === 0;
          const activePlayersCount = players.filter((p) => !p.archived).length;

          return (
            <div
              key={stat.playerId}
              className="bg-[#121217] border border-[#2a2a38] hover:border-[#38384d] rounded-2xl p-4 shadow-xl transition-all"
            >
              {/* Header: Rank + Name + Won Stakes & Net Badges */}
              <div className="flex items-start justify-between mb-2 gap-2">
                <div className="flex items-start gap-2.5">
                  {/* Rank badge */}
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-xs shrink-0 mt-0.5 ${
                      idx === 0
                        ? 'bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-600 text-black shadow-gold-glow border border-amber-300'
                        : idx === 1
                        ? 'bg-gradient-to-br from-slate-100 via-cyan-100 to-slate-400 text-black shadow-cyan-glow border border-cyan-200'
                        : idx === 2
                        ? 'bg-gradient-to-br from-amber-600 via-orange-600 to-amber-700 text-white shadow-orange-glow border border-amber-500'
                        : 'bg-[#181822] text-zinc-400 border border-[#2a2a38]'
                    }`}
                  >
                    {idx === 0 ? '👑 1' : idx === 1 ? '2' : idx === 2 ? '3' : `${idx + 1}`}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-extrabold text-white text-base">
                        {stat.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-amber-400">
                      Won Stakes: {stat.gatoradesWon} 🍾
                    </span>
                  </div>
                </div>

                {/* Net Gatorades badge */}
                <div
                  className={`px-3 py-1 rounded-full text-xs font-black flex items-center gap-1 border shrink-0 ${
                    isPositive
                      ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400 shadow-emerald-glow'
                      : isNegative
                      ? 'bg-rose-500/15 border-rose-500/50 text-rose-400 shadow-rose-glow'
                      : 'bg-[#181822] border-[#2a2a38] text-zinc-400'
                  }`}
                >
                  <span>
                    {isPositive ? `+${stat.netBalance}` : `${stat.netBalance}`}
                  </span>
                  <span className="text-[10px] font-semibold">🍾</span>
                </div>
              </div>

              {/* Performance Metrics Grid */}
              <div className="grid grid-cols-5 gap-1.5 bg-[#0d0d12] p-2 rounded-xl border border-[#20202c] text-center text-xs mt-3">
                {/* Stakes Won */}
                <div>
                  <span className="text-[10px] text-zinc-400 font-medium flex items-center justify-center gap-0.5">
                    🍾 Won
                  </span>
                  <span className="font-black text-xs text-amber-400">
                    {stat.gatoradesWon} 🍾
                  </span>
                </div>

                {/* To Receive */}
                <div>
                  <span className="text-[10px] text-zinc-400 font-medium flex items-center justify-center gap-0.5">
                    <ArrowDownLeft className="w-3 h-3 text-sky-400" />
                    Recv
                  </span>
                  <span className="font-black text-xs text-sky-400">
                    {stat.toReceive} 🍾
                  </span>
                </div>

                {/* To Give */}
                <div>
                  <span className="text-[10px] text-zinc-400 font-medium flex items-center justify-center gap-0.5">
                    <ArrowUpRight className="w-3 h-3 text-orange-400" />
                    Give
                  </span>
                  <span className="font-black text-xs text-orange-400">
                    {stat.toGive} 🍾
                  </span>
                </div>

                {/* Matches W - L */}
                <div>
                  <span className="text-[10px] text-zinc-400 font-medium flex items-center justify-center gap-0.5">
                    <Trophy className="w-3 h-3 text-amber-400" />
                    W - L
                  </span>
                  <span className="font-black text-xs text-white">
                    {stat.wins}-{stat.losses}
                  </span>
                </div>

                {/* Win Rate */}
                <div>
                  <span className="text-[10px] text-zinc-400 font-medium flex items-center justify-center gap-0.5">
                    <Percent className="w-3 h-3 text-sky-400" />
                    Win %
                  </span>
                  <span className="font-black text-xs text-sky-400">
                    {stat.winRate}%
                  </span>
                </div>
              </div>

              {/* Archive option if 0 debts and user wants to manage */}
              {canArchive && activePlayersCount > 4 && (
                <div className="mt-2 pt-2 border-t border-[#22222e] flex justify-end">
                  <button
                    type="button"
                    onClick={() => onArchivePlayer(stat.playerId)}
                    className="text-[11px] text-zinc-400 hover:text-red-400 flex items-center gap-1 transition-colors py-1 px-2 rounded-lg hover:bg-[#181822]"
                    title="Archive player (zero pending debts)"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>Archive Player</span>
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Player Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <h3 className="text-base font-extrabold text-white mb-1 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-orange-400" />
              <span>Add New Player</span>
            </h3>
            <p className="text-xs text-zinc-400 mb-4">
              Enter the player's name to add them to the roster.
            </p>

            {addError && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-medium flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                <span>{addError}</span>
              </div>
            )}

            <form onSubmit={handleAddSubmit}>
              <div className="mb-4">
                <input
                  type="text"
                  autoFocus
                  value={newPlayerName}
                  onChange={(e) => {
                    setNewPlayerName(e.target.value);
                    setAddError(null);
                  }}
                  placeholder="e.g. Ramesh"
                  className="w-full bg-[#0d0d12] border border-[#2a2a38] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500 min-h-[44px]"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-[#2a2a38] text-zinc-300 font-semibold text-xs hover:bg-[#181822] transition-colors min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-white font-black text-xs shadow-orange-glow transition-all min-h-[44px]"
                >
                  Add to Roster
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

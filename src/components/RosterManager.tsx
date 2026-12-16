import React, { useState } from 'react';
import type { Player, PlayerStats } from '../types';
import { Users, UserPlus, Archive, RotateCcw, X, AlertCircle } from 'lucide-react';

interface RosterManagerProps {
  players: Player[];
  playerStats: PlayerStats[];
  onClose: () => void;
  onAddPlayer: (name: string) => boolean;
  onArchivePlayer: (playerId: string) => boolean;
  onUnarchivePlayer: (playerId: string) => void;
}

export const RosterManager: React.FC<RosterManagerProps> = ({
  players,
  playerStats,
  onClose,
  onAddPlayer,
  onArchivePlayer,
  onUnarchivePlayer,
}) => {
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const statsMap = new Map(playerStats.map((s) => [s.playerId, s]));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) {
      setError('Please enter a name.');
      return;
    }
    const ok = onAddPlayer(clean);
    if (!ok) {
      setError('A player with this name already exists.');
      return;
    }
    setNewName('');
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-panel border border-white/20 rounded-2xl w-full max-w-md p-6 shadow-2xl relative max-h-[85vh] flex flex-col">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white p-2 rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Close roster"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Title */}
        <div className="flex items-center gap-2.5 mb-4">
          <div className="w-10 h-10 rounded-xl bg-orange-500/20 border border-orange-500/40 text-orange-400 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white tracking-wide">Player Roster</h2>
            <p className="text-xs text-zinc-400">Manage active players &amp; add newcomers</p>
          </div>
        </div>

        {/* Add Player Form */}
        <form onSubmit={handleAdd} className="mb-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setError(null);
              }}
              placeholder="Add new player name..."
              className="flex-1 bg-[#0d0d12] border border-[#2a2a38] rounded-xl px-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500 min-h-[44px]"
            />
            <button
              type="submit"
              className="glass-gloss px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500/90 to-amber-500/90 hover:brightness-110 text-white font-black text-xs shadow-orange-glow transition-all flex items-center gap-1.5 min-h-[44px]"
            >
              <UserPlus className="w-4 h-4 stroke-[2.5]" />
              <span>Add</span>
            </button>
          </div>
          {error && (
            <div className="mt-2 text-xs text-red-400 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>{error}</span>
            </div>
          )}
        </form>

        {/* Players List */}
        <div className="overflow-y-auto flex-1 space-y-2 pr-1">
          {players.map((player) => {
            const stat = statsMap.get(player.id);
            const hasPendingDebts = (stat?.toGive || 0) > 0 || (stat?.toReceive || 0) > 0;

            return (
              <div
                key={player.id}
                className="bg-[#0d0d12] border border-[#20202c] rounded-xl p-3 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-sm">{player.name}</span>
                    {player.archived && (
                      <span className="text-[10px] bg-[#181822] text-zinc-400 px-1.5 py-0.5 rounded">
                        Archived
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-400 flex items-center gap-2 mt-0.5">
                    <span>Matches: {stat?.matchesPlayed || 0}</span>
                    <span>•</span>
                    <span className={stat && stat.netBalance > 0 ? 'text-orange-400 font-bold' : stat && stat.netBalance < 0 ? 'text-red-400 font-bold' : ''}>
                      Net: {stat && stat.netBalance > 0 ? `+${stat.netBalance}` : stat?.netBalance || 0} 🍾
                    </span>
                  </div>
                </div>

                <div>
                  {player.archived ? (
                    <button
                      type="button"
                      onClick={() => onUnarchivePlayer(player.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#181822] hover:bg-[#20202c] text-zinc-300 text-xs font-semibold flex items-center gap-1"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restore</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={hasPendingDebts}
                      onClick={() => onArchivePlayer(player.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all ${
                        hasPendingDebts
                          ? 'opacity-40 cursor-not-allowed text-zinc-500 bg-[#121217]'
                          : 'text-zinc-400 hover:text-red-400 hover:bg-[#181822]'
                      }`}
                      title={
                        hasPendingDebts
                          ? 'Cannot archive player with active pending Gatorade debts'
                          : 'Archive player from roster'
                      }
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{hasPendingDebts ? 'Active Debts' : 'Archive'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-[#20202c] mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-4 rounded-xl bg-[#181822] hover:bg-[#20202c] text-white font-bold text-xs transition-colors min-h-[44px]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

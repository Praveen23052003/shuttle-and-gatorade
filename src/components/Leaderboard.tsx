import React, { useState, useMemo } from 'react';
import type { Player, PlayerStats } from '../types';
import { 
  Trophy, 
  UserPlus, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Percent, 
  Archive, 
  AlertCircle,
  Coins
} from 'lucide-react';
import { 
  getDefaultCourtFee, 
  computePlayerPaymentBreakdowns, 
  GATORADE_PRICE_RS 
} from '../utils/engine';

interface LeaderboardProps {
  playerStats: PlayerStats[];
  players: Player[];
  selectedSessionPlayerIds?: string[];
  customCourtFee?: number;
  onUpdateCustomCourtFee?: (fee: number) => void;
  onAddPlayer: (name: string) => boolean;
  onArchivePlayer: (playerId: string) => boolean;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  playerStats,
  players,
  selectedSessionPlayerIds = [],
  customCourtFee,
  onUpdateCustomCourtFee,
  onAddPlayer,
  onArchivePlayer,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);

  // Court pricing logic (Mon-Thu: 300, Fri-Sun: 350)
  const courtDefaultInfo = useMemo(() => getDefaultCourtFee(), []);
  const effectiveCourtFee = customCourtFee !== undefined ? customCourtFee : courtDefaultInfo.defaultFee;

  // Active session players present
  const sessionPlayerIds = useMemo(() => {
    if (selectedSessionPlayerIds.length > 0) return selectedSessionPlayerIds;
    return players.filter((p) => !p.archived).map((p) => p.id);
  }, [selectedSessionPlayerIds, players]);

  // Compute payments for all players
  const paymentBreakdowns = useMemo(() => {
    return computePlayerPaymentBreakdowns(playerStats, sessionPlayerIds, effectiveCourtFee);
  }, [playerStats, sessionPlayerIds, effectiveCourtFee]);

  const paymentMap = useMemo(() => {
    return new Map(paymentBreakdowns.map((pb) => [pb.playerId, pb]));
  }, [paymentBreakdowns]);

  const presentCount = sessionPlayerIds.length || 1;
  const courtSharePerPerson = Math.round((effectiveCourtFee / presentCount) * 10) / 10;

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
            <span>Standings &amp; Bill Share</span>
          </h1>
          <p className="text-xs text-slate-400">
            Performance, court fee split &amp; Gatorade payments
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAddError(null);
            setShowAddModal(true);
          }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gator-lime hover:bg-gator-lime-hover text-black font-extrabold text-xs shadow-lime-glow transition-all active:scale-95 min-h-[44px]"
        >
          <UserPlus className="w-4 h-4 stroke-[2.5]" />
          <span>Add Player</span>
        </button>
      </div>

      {/* 1. SESSION COURT & GATORADE PRICING CARD */}
      <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-4 mb-4 shadow-xl">
        <div className="flex items-center justify-between mb-2 pb-2 border-b border-court-700/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-black">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <span>Session Fee Calculator</span>
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-court-800 text-amber-300 border border-amber-500/30 font-mono">
                  {courtDefaultInfo.dayName}
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Mon-Thu: ₹300 | Fri-Sun: ₹350 | Gatorade: ₹{GATORADE_PRICE_RS}/bottle
              </p>
            </div>
          </div>

          {/* Quick toggle for fee */}
          {onUpdateCustomCourtFee && (
            <div className="flex items-center gap-1 bg-[#0b1410] p-1 rounded-lg border border-court-750">
              <button
                type="button"
                onClick={() => onUpdateCustomCourtFee(300)}
                className={`px-2 py-1 rounded text-[10px] font-black transition-all ${
                  effectiveCourtFee === 300
                    ? 'bg-amber-400 text-black shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ₹300 (Wkday)
              </button>
              <button
                type="button"
                onClick={() => onUpdateCustomCourtFee(350)}
                className={`px-2 py-1 rounded text-[10px] font-black transition-all ${
                  effectiveCourtFee === 350
                    ? 'bg-amber-400 text-black shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ₹350 (Wkend)
              </button>
            </div>
          )}
        </div>

        {/* Live Calculation Pill Grid */}
        <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
          <div className="bg-[#0b1410] p-2 rounded-xl border border-court-800">
            <span className="text-[10px] text-slate-400 font-medium block">Total Court</span>
            <span className="font-extrabold text-sm text-white">₹{effectiveCourtFee}</span>
          </div>
          <div className="bg-[#0b1410] p-2 rounded-xl border border-court-800">
            <span className="text-[10px] text-slate-400 font-medium block">Present Players</span>
            <span className="font-extrabold text-sm text-white">{presentCount}</span>
          </div>
          <div className="bg-[#0b1410] p-2 rounded-xl border border-court-800">
            <span className="text-[10px] text-slate-400 font-medium block">Court Share / Guy</span>
            <span className="font-extrabold text-sm text-gator-lime">₹{courtSharePerPerson}</span>
          </div>
        </div>
      </div>

      {/* 2. STATS CARDS WITH AMOUNT BREAKDOWN UNDER NAMES */}
      <div className="space-y-3">
        {playerStats.map((stat, idx) => {
          const isPositive = stat.netBalance > 0;
          const isNegative = stat.netBalance < 0;
          const playerObj = players.find((p) => p.id === stat.playerId);
          const canArchive = stat.toGive === 0 && stat.toReceive === 0 && stat.netBalance === 0;
          const payment = paymentMap.get(stat.playerId);

          return (
            <div
              key={stat.playerId}
              className="bg-[#111f1a] border border-court-700 hover:border-court-600 rounded-2xl p-4 shadow-lg transition-all"
            >
              {/* Header: Rank + Name + Standings Badge */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-start gap-2.5">
                  {/* Rank badge */}
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs shrink-0 mt-0.5 ${
                      idx === 0
                        ? 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                        : idx === 1
                        ? 'bg-slate-300/20 text-slate-200 border border-slate-300/40'
                        : idx === 2
                        ? 'bg-amber-700/20 text-amber-500 border border-amber-600/40'
                        : 'bg-court-800 text-slate-400 border border-court-700'
                    }`}
                  >
                    {idx === 0 ? '1' : idx === 1 ? '2' : idx === 2 ? '3' : `${idx + 1}`}
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-extrabold text-white text-base">
                        {stat.name}
                      </span>
                      {payment && !payment.isPresent && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-court-800 text-slate-400 border border-court-750">
                          Away
                        </span>
                      )}
                      {playerObj?.archived && (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-court-800 text-slate-400">
                          Archived
                        </span>
                      )}
                    </div>

                    {/* === FINANCIAL BREAKDOWN DIRECTLY UNDER PLAYER NAME === */}
                    {payment && (
                      <div className="mt-1.5 flex items-center gap-1.5 flex-wrap text-xs">
                        {/* Court Money */}
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0b1410] border border-court-700 text-slate-200">
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Court:</span>
                          <strong className="text-white font-mono font-bold">
                            ₹{payment.courtMoney}
                          </strong>
                        </div>

                        {/* Gatorade Money */}
                        <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0b1410] border border-court-700 text-slate-200">
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Gatorade:</span>
                          <strong
                            className={`font-mono font-bold ${
                              payment.gatoradeMoneyToPay > 0
                                ? 'text-gator-orange'
                                : payment.gatoradeMoneyToReceive > 0
                                ? 'text-gator-lime'
                                : 'text-slate-400'
                            }`}
                          >
                            {payment.gatoradeMoneyToPay > 0
                              ? `+₹${payment.gatoradeMoneyToPay}`
                              : payment.gatoradeMoneyToReceive > 0
                              ? `-₹${payment.gatoradeMoneyToReceive}`
                              : '₹0'}
                          </strong>
                          {payment.gatoradeBottlesOwed > 0 && (
                            <span className="text-[9px] text-slate-400 font-mono">
                              ({payment.gatoradeBottlesOwed}×20)
                            </span>
                          )}
                        </div>

                        {/* Total of Both Amount */}
                        <div className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-gradient-to-r from-amber-500/20 to-gator-orange/20 border border-amber-500/40 text-amber-300 shadow-sm">
                          <span className="text-[10px] text-amber-400/90 font-extrabold uppercase">Total:</span>
                          <strong className="text-sm font-black text-amber-300 font-mono">
                            ₹{payment.totalToPay}
                          </strong>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Net Gatorades badge */}
                <div
                  className={`px-3 py-1 rounded-full text-xs font-black flex items-center gap-1 border shrink-0 ${
                    isPositive
                      ? 'bg-gator-lime/15 border-gator-lime/40 text-gator-lime'
                      : isNegative
                      ? 'bg-gator-orange/15 border-gator-orange/40 text-gator-orange'
                      : 'bg-court-800 border-court-600 text-slate-400'
                  }`}
                >
                  <span>
                    {isPositive ? `+${stat.netBalance}` : `${stat.netBalance}`}
                  </span>
                  <span className="text-[10px] font-semibold">🍾</span>
                </div>
              </div>

              {/* Performance Metrics Grid */}
              <div className="grid grid-cols-4 gap-2 bg-[#0b1410] p-2 rounded-xl border border-court-750 text-center text-xs mt-3">
                {/* To Receive */}
                <div>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-0.5">
                    <ArrowDownLeft className="w-3 h-3 text-gator-lime" />
                    To Recv
                  </span>
                  <span className="font-black text-xs text-gator-lime">
                    {stat.toReceive} 🍾
                  </span>
                </div>

                {/* To Give */}
                <div>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-0.5">
                    <ArrowUpRight className="w-3 h-3 text-gator-orange" />
                    To Give
                  </span>
                  <span className="font-black text-xs text-gator-orange">
                    {stat.toGive} 🍾
                  </span>
                </div>

                {/* Matches W - L */}
                <div>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-0.5">
                    <Trophy className="w-3 h-3 text-amber-400" />
                    W - L
                  </span>
                  <span className="font-black text-xs text-white">
                    {stat.wins} - {stat.losses}
                  </span>
                </div>

                {/* Win Rate */}
                <div>
                  <span className="text-[10px] text-slate-400 font-medium flex items-center justify-center gap-0.5">
                    <Percent className="w-3 h-3 text-sky-400" />
                    Win %
                  </span>
                  <span className="font-black text-xs text-sky-400">
                    {stat.winRate}%
                  </span>
                </div>
              </div>

              {/* Archive option if 0 debts and user wants to manage */}
              {canArchive && !playerObj?.archived && players.length > 4 && (
                <div className="mt-2 pt-2 border-t border-court-800 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onArchivePlayer(stat.playerId)}
                    className="text-[11px] text-slate-400 hover:text-red-400 flex items-center gap-1 transition-colors py-1 px-2 rounded-lg hover:bg-court-800"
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
          <div className="bg-[#111f1a] border border-court-600 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <h3 className="text-base font-extrabold text-white mb-1 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-gator-lime" />
              <span>Add New Player</span>
            </h3>
            <p className="text-xs text-slate-400 mb-4">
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
                  className="w-full bg-[#0b1410] border border-court-600 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-gator-lime min-h-[44px]"
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="flex-1 py-2.5 px-3 rounded-xl border border-court-600 text-slate-300 font-semibold text-xs hover:bg-court-800 transition-colors min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-gator-lime text-black font-extrabold text-xs shadow-lime-glow hover:bg-gator-lime-hover transition-all min-h-[44px]"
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

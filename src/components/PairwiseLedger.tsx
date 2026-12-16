import React, { useState } from 'react';
import type { PairwiseDebt } from '../types';
import { Wine, CheckCircle2, Search, ArrowRight, Sparkles, PlusCircle } from 'lucide-react';

interface PairwiseLedgerProps {
  debts: PairwiseDebt[];
  onOpenSettleModal: (debt: PairwiseDebt) => void;
  onQuickSettleOne: (debt: PairwiseDebt) => void;
  onOpenCustomBetModal: () => void;
}

export const PairwiseLedger: React.FC<PairwiseLedgerProps> = ({
  debts,
  onOpenSettleModal,
  onQuickSettleOne,
  onOpenCustomBetModal,
}) => {
  const [search, setSearch] = useState('');

  const filteredDebts = debts.filter(
    (d) =>
      d.debtorName.toLowerCase().includes(search.toLowerCase()) ||
      d.creditorName.toLowerCase().includes(search.toLowerCase())
  );

  const totalOwed = debts.reduce((sum, d) => sum + d.amount, 0);

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Pairwise Gatorade Debts</span>
          </h1>
          <p className="text-xs text-slate-400">
            Smart net simplified debts (reciprocal balances auto-cleared)
          </p>
        </div>

        <div className="flex items-center gap-2">
          {totalOwed > 0 && (
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gator-orange/15 border border-gator-orange/30 text-gator-orange text-xs font-black">
              <Wine className="w-4 h-4" />
              <span>{totalOwed} Bottles Total</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenCustomBetModal}
            className="glass-gloss flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-orange-300 text-xs font-extrabold shadow-sm active:scale-95 transition-all min-h-[38px]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>+ Add Raised Bet</span>
          </button>
        </div>
      </div>

      {/* Search Bar if multiple debts */}
      {debts.length > 3 && (
        <div className="relative mb-4">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by player name..."
            className="w-full bg-[#121217] border border-[#2a2a38] rounded-xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500 min-h-[44px]"
          />
        </div>
      )}

      {/* Empty State */}
      {debts.length === 0 ? (
        <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl p-8 text-center my-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-orange-500/20 border border-orange-500/40 text-orange-400 flex items-center justify-center mx-auto mb-3 shadow-orange-glow">
            <Sparkles className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-white mb-1">All Debts Settled!</h3>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto mb-4">
            Nobody owes any Gatorades right now. Everyone is all squared up!
          </p>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#181822] text-orange-400 text-xs font-bold border border-[#2a2a38]">
            <span>🏸 Time to play another game!</span>
          </div>
        </div>
      ) : filteredDebts.length === 0 ? (
        <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl p-6 text-center text-zinc-400 text-xs">
          No matching debts found for &quot;{search}&quot;.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDebts.map((debt) => (
            <div
              key={`${debt.debtorId}->${debt.creditorId}`}
              className="bg-[#121217] border border-[#2a2a38] hover:border-[#38384d] rounded-2xl p-4 shadow-xl transition-all relative overflow-hidden group"
            >
              {/* Highlight bar */}
              <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-orange-500 to-amber-500" />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {/* Players & Direction */}
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap text-sm font-bold text-white mb-1.5">
                    <span className="px-2.5 py-1 rounded-lg bg-orange-500/15 border border-orange-500/30 text-orange-400 font-extrabold">
                      {debt.debtorName}
                    </span>
                    <span className="text-xs text-zinc-400 font-medium flex items-center gap-1">
                      owes <ArrowRight className="w-3.5 h-3.5 text-zinc-500" />
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-sky-500/15 border border-sky-500/30 text-sky-400 font-extrabold">
                      {debt.creditorName}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <span className="font-extrabold text-white text-base">
                      {debt.amount} Gatorade{debt.amount > 1 ? 's' : ''}
                    </span>
                    <span className="flex items-center gap-0.5">
                      {Array.from({ length: Math.min(debt.amount, 5) }).map((_, i) => (
                        <span key={i} title="Gatorade bottle">🍾</span>
                      ))}
                      {debt.amount > 5 && (
                        <span className="text-[10px] text-zinc-500 font-mono">+{debt.amount - 5}</span>
                      )}
                    </span>
                  </div>
                </div>

                {/* Settle Action Buttons */}
                <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                  {debt.amount > 1 && (
                    <button
                      type="button"
                      onClick={() => onQuickSettleOne(debt)}
                      className="glass-gloss px-3 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/20 text-zinc-100 hover:text-white text-xs font-bold transition-all min-h-[44px] flex items-center gap-1 active:scale-95"
                      title="Settle 1 bottle immediately"
                    >
                      <span>-1 🍾</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenSettleModal(debt)}
                    className="glass-gloss flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500/90 to-amber-500/90 hover:brightness-110 text-white font-black text-xs shadow-orange-glow transition-all min-h-[44px] flex items-center justify-center gap-1.5 active:scale-95"
                  >
                    <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                    <span>Settle / Paid</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import type { PairwiseDebt } from '../types';
import { Check, X, Wine } from 'lucide-react';

interface SettleModalProps {
  debt: PairwiseDebt | null;
  onClose: () => void;
  onConfirm: (debtorId: string, creditorId: string, amount: number, note?: string) => void;
}

export const SettleModal: React.FC<SettleModalProps> = ({ debt, onClose, onConfirm }) => {
  if (!debt) return null;

  const [settleAmount, setSettleAmount] = useState<number>(debt.amount);
  const [note, setNote] = useState<string>('');

  const handleSettle = (amountToSettle: number) => {
    if (amountToSettle <= 0) return;
    onConfirm(debt.debtorId, debt.creditorId, amountToSettle, note.trim() || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-panel border border-white/20 rounded-2xl w-full max-w-md p-6 shadow-2xl relative text-left">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-zinc-400 hover:text-white p-2 rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
            <Wine className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-wide">Settle Gatorade Bet</h3>
            <p className="text-xs text-zinc-400">Log payment & balance reduction</p>
          </div>
        </div>

        {/* Debt Detail Card */}
        <div className="bg-[#0d0d12] border border-[#20202c] rounded-xl p-4 mb-5">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-zinc-400 font-medium">Debtor (Payer):</span>
            <span className="font-bold text-sky-400 px-2.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30">
              {debt.debtorName}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-zinc-400 font-medium">Creditor (Receiver):</span>
            <span className="font-bold text-orange-400 px-2.5 py-0.5 rounded-md bg-orange-500/15 border border-orange-500/30">
              {debt.creditorName}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm pt-2 border-t border-[#20202c]">
            <span className="text-zinc-300 font-semibold">Active Net Debt:</span>
            <span className="text-base font-extrabold text-white">
              {debt.amount} Gatorade{debt.amount > 1 ? 's' : ''} 🍾
            </span>
          </div>
        </div>

        {/* Quick Amount Selection */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-zinc-300 uppercase tracking-wider mb-2">
            Select Settlement Amount
          </label>
          <div className="grid grid-cols-2 gap-2">
            {debt.amount > 1 && (
              <button
                type="button"
                onClick={() => setSettleAmount(1)}
                className={`py-3 px-3 rounded-xl border text-sm font-bold min-h-[44px] transition-all flex items-center justify-center gap-1.5 ${
                  settleAmount === 1
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-500 font-black shadow-orange-glow'
                    : 'bg-[#181822] border-[#2a2a38] text-zinc-200 hover:border-[#38384a]'
                }`}
              >
                <span>Partial (-1 Bottle)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSettleAmount(debt.amount)}
              className={`py-3 px-3 rounded-xl border text-sm font-bold min-h-[44px] transition-all flex items-center justify-center gap-1.5 ${
                debt.amount <= 1 ? 'col-span-2' : ''
              } ${
                settleAmount === debt.amount
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-500 font-black shadow-orange-glow'
                  : 'bg-[#181822] border-[#2a2a38] text-zinc-200 hover:border-[#38384a]'
              }`}
            >
              <span>Full Settle ({debt.amount} Bottle{debt.amount > 1 ? 's' : ''})</span>
            </button>
          </div>
        </div>

        {/* Custom Note */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
            Note (Optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Handed over blue Gatorade at court"
            className="w-full bg-[#0d0d12] border border-[#2a2a38] rounded-xl px-3.5 py-2.5 text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-orange-500 transition-colors min-h-[44px]"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="glass-gloss flex-1 py-3 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-zinc-200 font-semibold transition-all min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSettle(settleAmount)}
            className="glass-gloss flex-1 py-3 px-4 rounded-xl bg-gradient-to-r from-orange-500/90 to-amber-500/90 hover:brightness-110 text-white font-extrabold shadow-orange-glow transition-all flex items-center justify-center gap-2 min-h-[44px]"
          >
            <Check className="w-5 h-5 stroke-[2.5]" />
            <span>Mark Paid ({settleAmount})</span>
          </button>
        </div>
      </div>
    </div>
  );
};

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111f1a] border border-court-600 rounded-2xl w-full max-w-md p-6 shadow-2xl relative text-left">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-2 rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-gator-lime/20 border border-gator-lime/40 flex items-center justify-center text-gator-lime">
            <Wine className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-wide">Settle Gatorade Bet</h3>
            <p className="text-xs text-slate-400">Log payment & balance reduction</p>
          </div>
        </div>

        {/* Debt Detail Card */}
        <div className="bg-[#0b1410] border border-court-700 rounded-xl p-4 mb-5">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-slate-400 font-medium">Debtor (Payer):</span>
            <span className="font-bold text-gator-orange px-2.5 py-0.5 rounded-md bg-gator-orange/15 border border-gator-orange/30">
              {debt.debtorName}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-slate-400 font-medium">Creditor (Receiver):</span>
            <span className="font-bold text-gator-lime px-2.5 py-0.5 rounded-md bg-gator-lime/15 border border-gator-lime/30">
              {debt.creditorName}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm pt-2 border-t border-court-800">
            <span className="text-slate-300 font-semibold">Active Net Debt:</span>
            <span className="text-base font-extrabold text-white">
              {debt.amount} Gatorade{debt.amount > 1 ? 's' : ''} 🍾
            </span>
          </div>
        </div>

        {/* Quick Amount Selection */}
        <div className="mb-4">
          <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
            Select Settlement Amount
          </label>
          <div className="grid grid-cols-2 gap-2">
            {debt.amount > 1 && (
              <button
                type="button"
                onClick={() => setSettleAmount(1)}
                className={`py-3 px-3 rounded-xl border text-sm font-bold min-h-[44px] transition-all flex items-center justify-center gap-1.5 ${
                  settleAmount === 1
                    ? 'bg-gator-lime text-black border-gator-lime font-black shadow-lime-glow'
                    : 'bg-[#162923] border-court-600 text-slate-200 hover:border-court-500'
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
                  ? 'bg-gator-lime text-black border-gator-lime font-black shadow-lime-glow'
                  : 'bg-[#162923] border-court-600 text-slate-200 hover:border-court-500'
              }`}
            >
              <span>Full Settle ({debt.amount} Bottle{debt.amount > 1 ? 's' : ''})</span>
            </button>
          </div>
        </div>

        {/* Custom Note */}
        <div className="mb-5">
          <label className="block text-xs font-semibold text-slate-400 mb-1.5">
            Note (Optional)
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Handed over blue Gatorade at court"
            className="w-full bg-[#0b1410] border border-court-600 rounded-xl px-3.5 py-2.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-gator-lime transition-colors min-h-[44px]"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-3 px-4 rounded-xl border border-court-600 text-slate-300 font-semibold hover:bg-court-800 transition-colors min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSettle(settleAmount)}
            className="flex-1 py-3 px-4 rounded-xl bg-gator-lime text-black font-extrabold hover:bg-gator-lime-hover shadow-lime-glow transition-all flex items-center justify-center gap-2 min-h-[44px]"
          >
            <Check className="w-5 h-5 stroke-[2.5]" />
            <span>Mark Paid ({settleAmount})</span>
          </button>
        </div>
      </div>
    </div>
  );
};

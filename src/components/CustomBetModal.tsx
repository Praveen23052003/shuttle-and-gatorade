import React, { useState } from 'react';
import type { Player } from '../types';
import { Wine, X, Plus, AlertCircle } from 'lucide-react';

interface CustomBetModalProps {
  players: Player[];
  onClose: () => void;
  onAddCustomBet: (debtorId: string, creditorId: string, amount: number, reason: string) => void;
}

export const CustomBetModal: React.FC<CustomBetModalProps> = ({
  players,
  onClose,
  onAddCustomBet,
}) => {
  const activePlayers = players.filter((p) => !p.archived);
  const [debtorId, setDebtorId] = useState<string>(activePlayers[0]?.id || '');
  const [creditorId, setCreditorId] = useState<string>(activePlayers[1]?.id || '');
  const [amount, setAmount] = useState<number>(1);
  const [reason, setReason] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!debtorId || !creditorId) {
      setError('Please select both players.');
      return;
    }
    if (debtorId === creditorId) {
      setError('Debtor and Creditor cannot be the same person.');
      return;
    }
    if (amount <= 0) {
      setError('Amount must be at least 1 Gatorade.');
      return;
    }

    onAddCustomBet(
      debtorId,
      creditorId,
      amount,
      reason.trim() || 'Custom / Individual Raised Bet'
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111f1a] border border-court-600 rounded-2xl w-full max-w-md p-6 shadow-2xl relative text-left">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white p-2 rounded-xl transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-gator-orange/20 border border-gator-orange/40 flex items-center justify-center text-gator-orange">
            <Wine className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white tracking-wide">
              Add Individual / Raised Bet
            </h3>
            <p className="text-xs text-slate-400">
              Record a direct Gatorade bet or raised stake between two players
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Who Owes (Debtor) */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Who Owes / Lost Bet (Payer)
            </label>
            <select
              aria-label="Debtor Player"
              value={debtorId}
              onChange={(e) => {
                setDebtorId(e.target.value);
                setError(null);
              }}
              className="w-full bg-[#0b1410] border border-court-600 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gator-orange focus:outline-none focus:border-gator-orange min-h-[44px]"
            >
              {activePlayers.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === creditorId}>
                  {p.name} {p.id === creditorId ? '(Selected as receiver)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Who Receives (Creditor) */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Who Receives / Won Bet (Receiver)
            </label>
            <select
              aria-label="Creditor Player"
              value={creditorId}
              onChange={(e) => {
                setCreditorId(e.target.value);
                setError(null);
              }}
              className="w-full bg-[#0b1410] border border-court-600 rounded-xl px-3.5 py-2.5 text-xs font-bold text-gator-lime focus:outline-none focus:border-gator-lime min-h-[44px]"
            >
              {activePlayers.map((p) => (
                <option key={p.id} value={p.id} disabled={p.id === debtorId}>
                  {p.name} {p.id === debtorId ? '(Selected as payer)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Amount Stepper */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1">
              Number of Gatorades
            </label>
            <div className="flex items-center gap-3 bg-[#0b1410] p-2 rounded-xl border border-court-700">
              <button
                type="button"
                onClick={() => setAmount((prev) => Math.max(1, prev - 1))}
                className="w-10 h-10 rounded-lg bg-court-800 hover:bg-court-700 text-white font-black flex items-center justify-center min-h-[44px] min-w-[44px]"
              >
                -
              </button>
              <div className="flex-1 text-center font-black text-lg text-white">
                {amount} 🍾
              </div>
              <button
                type="button"
                onClick={() => setAmount((prev) => Math.min(20, prev + 1))}
                className="w-10 h-10 rounded-lg bg-court-800 hover:bg-court-700 text-white font-black flex items-center justify-center min-h-[44px] min-w-[44px]"
              >
                +
              </button>
            </div>
          </div>

          {/* Reason / Note */}
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1">
              Reason / Bet Description (Optional)
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Raised stake on smash rally, Side bet"
              className="w-full bg-[#0b1410] border border-court-600 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-court-500 min-h-[44px]"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-xl border border-court-600 text-slate-300 font-bold text-xs hover:bg-court-800 transition-colors min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 px-4 rounded-xl bg-gator-orange hover:bg-gator-orange-hover text-black font-extrabold text-xs shadow-orange-glow transition-all flex items-center justify-center gap-1.5 min-h-[44px]"
            >
              <Plus className="w-4 h-4 stroke-[3]" />
              <span>Record Bet ({amount} 🍾)</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

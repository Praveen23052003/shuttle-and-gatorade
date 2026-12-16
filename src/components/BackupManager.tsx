import React, { useEffect, useRef, useState } from 'react';
import type { AppState } from '../types';
import {
  generateNotepadBackup,
  formatWhatsAppSummary,
  parseBackupFileContent,
} from '../utils/engine';
import { getStorageUsage } from '../utils/storage';
import {
  FileText,
  Download,
  Share2,
  Upload,
  Trash2,
  RotateCcw,
  HardDrive,
  AlertTriangle,
  FileCode2,
  Check,
} from 'lucide-react';

const HOLD_RESET_DURATION_MS = 1500;

interface BackupManagerProps {
  state: AppState;
  onRestoreState: (restored: AppState) => void;
  onClearSettledHistory: () => void;
  onResetAllData: () => void;
  onShowToast: (message: string, type: 'success' | 'error' | 'info') => void;
}

export const BackupManager: React.FC<BackupManagerProps> = ({
  state,
  onRestoreState,
  onClearSettledHistory,
  onResetAllData,
  onShowToast,
}) => {
  const [copiedWhatsApp, setCopiedWhatsApp] = useState(false);
  const [showCleanModal, setShowCleanModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHoldingReset, setIsHoldingReset] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<AppState | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);

  const cancelHoldReset = () => {
    if (holdRafRef.current !== null) {
      cancelAnimationFrame(holdRafRef.current);
      holdRafRef.current = null;
    }
    setIsHoldingReset(false);
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        cancelAnimationFrame(holdRafRef.current);
      }
    };
  }, []);

  const startHoldReset = () => {
    if (holdRafRef.current !== null) return;
    setIsHoldingReset(true);
    holdStartRef.current = performance.now();

    const step = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const pct = Math.min(100, (elapsed / HOLD_RESET_DURATION_MS) * 100);
      setHoldProgress(pct);

      if (pct >= 100) {
        holdRafRef.current = null;
        setIsHoldingReset(false);
        setHoldProgress(0);
        setShowResetModal(false);
        onResetAllData();
        return;
      }

      holdRafRef.current = requestAnimationFrame(step);
    };

    holdRafRef.current = requestAnimationFrame(step);
  };

  const storageInfo = getStorageUsage();

  // Copy for WhatsApp
  const handleCopyWhatsApp = async () => {
    try {
      const text = formatWhatsAppSummary(state);
      await navigator.clipboard.writeText(text);
      setCopiedWhatsApp(true);
      onShowToast('Copied summary for WhatsApp! 📲', 'success');
      setTimeout(() => setCopiedWhatsApp(false), 2500);
    } catch {
      // Fallback for older browsers
      try {
        const text = formatWhatsAppSummary(state);
        const textarea = document.createElement('textarea');
        textarea.value = text;
        textarea.style.position = 'fixed';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        setCopiedWhatsApp(true);
        onShowToast('Copied summary for WhatsApp! 📲', 'success');
        setTimeout(() => setCopiedWhatsApp(false), 2500);
      } catch {
        onShowToast('Failed to copy to clipboard', 'error');
      }
    }
  };

  // Download Notepad .txt backup
  const handleDownloadNotepadTxt = () => {
    try {
      const content = generateNotepadBackup(state);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.href = url;
      a.download = `shuttle_gatorade_notepad_${timestamp}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onShowToast('Notepad backup downloaded! 📄', 'success');
    } catch (e) {
      onShowToast('Failed to generate Notepad backup', 'error');
      console.error(e);
    }
  };

  // Download raw .json backup
  const handleDownloadRawJson = () => {
    try {
      const content = JSON.stringify(state, null, 2);
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.href = url;
      a.download = `shuttle_gatorade_backup_${timestamp}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onShowToast('Raw JSON exported! 💾', 'success');
    } catch (e) {
      onShowToast('Failed to export JSON', 'error');
      console.error(e);
    }
  };

  // File Upload & Restore
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = parseBackupFileContent(text);
        setPendingRestore(parsed);
      } catch (err) {
        onShowToast((err as Error).message, 'error');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.onerror = () => {
      onShowToast('Failed to read file from disk', 'error');
    };
    reader.readAsText(file);
  };

  const confirmRestore = () => {
    if (!pendingRestore) return;
    onRestoreState(pendingRestore);
    setPendingRestore(null);
    onShowToast('State restored successfully from backup! 🎉', 'success');
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileSelect}
        accept=".txt,.json"
        className="hidden"
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Backup &amp; Storage Space</span>
          </h1>
          <p className="text-xs text-slate-400">
            Zero-DB client storage, Notepad exports &amp; season reset
          </p>
        </div>
      </div>

      {/* Storage Meter Card */}
      <div className="glass-panel border border-white/15 rounded-2xl p-4 mb-4 shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-orange-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Local Storage Meter
            </span>
          </div>
          <span className="text-xs font-mono font-bold text-orange-400">
            {storageInfo.kb} KB Used
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full glass-subpanel rounded-full h-2.5 overflow-hidden mb-3 border border-white/10">
          <div
            className="bg-gradient-to-r from-orange-500 to-amber-500 h-2.5 rounded-full transition-all duration-500"
            style={{ width: `${Math.max(2, storageInfo.percent)}%` }}
          />
        </div>

        {/* Counts Grid */}
        <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t border-white/10 text-xs">
          <div className="glass-subpanel p-2 rounded-xl border border-white/10">
            <span className="text-[10px] text-zinc-400 font-medium block">Players</span>
            <span className="font-extrabold text-sm text-white">{storageInfo.playersCount}</span>
          </div>
          <div className="glass-subpanel p-2 rounded-xl border border-white/10">
            <span className="text-[10px] text-zinc-400 font-medium block">Matches</span>
            <span className="font-extrabold text-sm text-white">{storageInfo.matchesCount}</span>
          </div>
          <div className="glass-subpanel p-2 rounded-xl border border-white/10">
            <span className="text-[10px] text-zinc-400 font-medium block">Settlements</span>
            <span className="font-extrabold text-sm text-white">{storageInfo.settlementsCount}</span>
          </div>
        </div>
      </div>

      {/* WhatsApp Quick Share Card */}
      <div className="glass-panel border border-white/15 rounded-2xl p-4 mb-4 shadow-xl">
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center justify-center">
              <Share2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Share to WhatsApp Group</h3>
              <p className="text-[11px] text-zinc-400">
                Formatted, emoji-clean ledger message ready to paste
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyWhatsApp}
          className={`glass-gloss w-full py-3 px-4 rounded-xl font-bold text-xs transition-all flex items-center justify-center gap-2 min-h-[44px] active:scale-98 ${
            copiedWhatsApp
              ? 'bg-gradient-to-r from-orange-500/90 to-amber-500/90 text-white font-extrabold'
              : 'bg-white/[0.08] hover:bg-white/[0.14] border border-white/20 text-orange-300'
          }`}
        >
          {copiedWhatsApp ? (
            <>
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Copied to Clipboard!</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              <span>Copy for WhatsApp</span>
            </>
          )}
        </button>
      </div>

      {/* Export & Backup Section */}
      <div className="glass-panel border border-white/15 rounded-2xl p-4 mb-4 shadow-xl space-y-3">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
          <Download className="w-4 h-4 text-orange-400" />
          <span>Export &amp; Notepad Backup</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Notepad Backup .txt */}
          <button
            type="button"
            onClick={handleDownloadNotepadTxt}
            className="glass-gloss p-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 text-left transition-all flex items-center gap-3 min-h-[48px] group active:scale-98"
          >
            <div className="w-8 h-8 rounded-lg bg-white/10 text-orange-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-xs text-white block">
                Notepad Backup (.txt)
              </span>
              <span className="text-[10px] text-zinc-400 truncate block">
                Human-readable + auto-restore
              </span>
            </div>
          </button>

          {/* Raw JSON */}
          <button
            type="button"
            onClick={handleDownloadRawJson}
            className="glass-gloss p-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 text-left transition-all flex items-center gap-3 min-h-[48px] group active:scale-98"
          >
            <div className="w-8 h-8 rounded-lg bg-white/10 text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <FileCode2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="font-bold text-xs text-white block">
                Raw JSON (.json)
              </span>
              <span className="text-[10px] text-zinc-400 truncate block">
                Direct state export
              </span>
            </div>
          </button>
        </div>

        {/* Restore From File */}
        <div className="pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="glass-gloss w-full py-2.5 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/20 text-zinc-100 text-xs font-bold transition-all flex items-center justify-center gap-2 min-h-[44px] active:scale-98"
          >
            <Upload className="w-4 h-4 text-orange-400" />
            <span>Restore from File (.txt or .json)</span>
          </button>
        </div>
      </div>

      {/* Storage Cleaner & Reset Section */}
      <div className="glass-panel border border-white/15 rounded-2xl p-4 shadow-xl space-y-2.5">
        <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
          <Trash2 className="w-4 h-4 text-orange-400" />
          <span>Space Cleaner &amp; Reset</span>
        </h3>

        {/* Clear Settled History Button */}
        <button
          type="button"
          onClick={() => setShowCleanModal(true)}
          className="glass-gloss w-full py-3 px-3 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 text-left transition-all flex items-center justify-between min-h-[44px] active:scale-98"
        >
          <div>
            <span className="font-bold text-xs text-slate-100 block">
              Clear Settled History Only
            </span>
            <span className="text-[10px] text-slate-300/80 block">
              Frees storage space while keeping active players &amp; unpaid debts intact
            </span>
          </div>
          <RotateCcw className="w-4 h-4 text-slate-300 shrink-0 ml-2" />
        </button>

        {/* Wipe & Fresh Season Button */}
        <button
          type="button"
          onClick={() => {
            cancelHoldReset();
            setShowResetModal(true);
          }}
          className="glass-gloss w-full py-3 px-3 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-400/35 text-left transition-all flex items-center justify-between min-h-[44px] active:scale-98"
        >
          <div>
            <span className="font-bold text-xs text-red-200 block">
              Clear All Data &amp; Fresh Season
            </span>
            <span className="text-[10px] text-red-300/80 block">
              Hold to confirm wipe of matches, debts, and reset to clean slate
            </span>
          </div>
          <Trash2 className="w-4 h-4 text-red-300 shrink-0 ml-2" />
        </button>
      </div>

      {/* Clean Settled History Modal */}
      {showCleanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-panel border border-white/20 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <div className="w-11 h-11 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center mb-3">
              <RotateCcw className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-white mb-1">
              Clear Settled History?
            </h3>
            <p className="text-xs text-zinc-300 mb-4">
              This will remove historical settled match logs to reduce storage.
              <strong className="text-white block mt-1">
                Your active players and unpaid Gatorade debts will be preserved 100%!
              </strong>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowCleanModal(false)}
                className="glass-gloss flex-1 py-2.5 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-zinc-200 text-xs font-bold transition-all min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowCleanModal(false);
                  onClearSettledHistory();
                }}
                className="glass-gloss flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 text-black text-xs font-black transition-all min-h-[44px]"
              >
                Clear History
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full Reset Modal (Hold to Confirm) */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-panel border border-red-400/40 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <div className="w-11 h-11 rounded-xl bg-red-500/25 text-red-300 border border-red-400/40 flex items-center justify-center mb-3">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-white mb-1">
              Start Fresh Season (Full Wipe)?
            </h3>
            <p className="text-xs text-zinc-300 mb-4">
              This permanently deletes all old matches, debts, settlements, and custom players to start a clean fresh season.
            </p>

            {/* Hold-to-Confirm Interactive Button */}
            <div className="mb-3">
              <button
                type="button"
                aria-label="Hold to confirm delete all data"
                onMouseDown={startHoldReset}
                onMouseUp={cancelHoldReset}
                onMouseLeave={cancelHoldReset}
                onTouchStart={(e) => {
                  e.preventDefault();
                  startHoldReset();
                }}
                onTouchEnd={cancelHoldReset}
                onTouchCancel={cancelHoldReset}
                onKeyDown={(e) => {
                  if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
                    e.preventDefault();
                    startHoldReset();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ' || e.key === 'Enter') {
                    cancelHoldReset();
                  }
                }}
                className={`glass-gloss w-full py-3.5 px-4 rounded-xl border text-xs font-black tracking-wide transition-all min-h-[50px] select-none cursor-pointer relative overflow-hidden ${
                  isHoldingReset
                    ? 'bg-red-950/80 border-red-400 text-white scale-[0.98]'
                    : 'bg-gradient-to-r from-red-600/80 to-rose-600/80 hover:brightness-110 border-red-400/60 text-white'
                }`}
              >
                {/* Live Hold Progress Fill */}
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-red-500 via-rose-500 to-amber-400 transition-none pointer-events-none"
                  style={{ width: `${holdProgress}%` }}
                />
                <span className="relative z-10 flex items-center justify-center gap-2 drop-shadow">
                  <Trash2 className="w-4 h-4" />
                  <span>
                    {isHoldingReset
                      ? `Holding... ${Math.round(holdProgress)}%`
                      : 'Hold 1.5s to Delete & Fresh Season'}
                  </span>
                </span>
              </button>
              <p className="text-[10px] text-zinc-400 text-center mt-1.5">
                Press and hold until the bar fills to delete all old data
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                cancelHoldReset();
                setShowResetModal(false);
              }}
              className="glass-gloss w-full py-2.5 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-zinc-200 text-xs font-bold transition-all min-h-[44px]"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Restore Preview Modal */}
      {pendingRestore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="glass-panel border border-orange-400/40 rounded-2xl w-full max-w-sm p-5 shadow-2xl relative">
            <div className="w-11 h-11 rounded-xl bg-orange-500/20 text-orange-400 border border-orange-500/30 flex items-center justify-center mb-3">
              <Upload className="w-5 h-5" />
            </div>
            <h3 className="text-base font-extrabold text-white mb-1">
              Restore Backup Data?
            </h3>
            <p className="text-xs text-zinc-300 mb-3">
              Found valid backup file. Restoring will replace current state:
            </p>
            <div className="glass-subpanel border border-white/10 rounded-xl p-3 mb-4 space-y-1 text-xs">
              <div className="flex justify-between text-zinc-300">
                <span>Players:</span>
                <span className="font-bold text-white">{pendingRestore.players.length}</span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Matches:</span>
                <span className="font-bold text-white">{pendingRestore.matches.length}</span>
              </div>
              <div className="flex justify-between text-zinc-300">
                <span>Settlements:</span>
                <span className="font-bold text-white">{pendingRestore.settlements.length}</span>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="glass-gloss flex-1 py-2.5 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 text-zinc-200 text-xs font-bold transition-all min-h-[44px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRestore}
                className="glass-gloss flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-white text-xs font-black shadow-orange-glow transition-all min-h-[44px]"
              >
                Restore Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

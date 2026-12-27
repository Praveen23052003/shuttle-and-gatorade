import React, { useState } from 'react';
import { 
  Shuffle, 
  Trophy, 
  History as HistoryIcon, 
  Database, 
  Swords, 
  Wine,
  Check,
  X
} from 'lucide-react';

export type TabType = 'match' | 'shuffler' | 'board' | 'history' | 'backup';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  pendingDebtsCount?: number;
  totalDebtsAmount: number;
  onOpenDebts?: () => void;
  isSynced: boolean;
  roomId: string;
  onChangeRoomId: (roomId: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  totalDebtsAmount,
  onOpenDebts,
  isSynced,
  roomId,
  onChangeRoomId,
}) => {
  const [editingRoom, setEditingRoom] = useState(false);
  const [roomInput, setRoomInput] = useState(roomId);

  const handleRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = roomInput.trim();
    if (trimmed) {
      onChangeRoomId(trimmed);
    }
    setEditingRoom(false);
  };
  const navItems: { id: TabType; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'match',
      label: 'Play',
      icon: <Swords className="w-5 h-5" />,
    },
    {
      id: 'shuffler',
      label: 'Shuffler',
      icon: <Shuffle className="w-5 h-5" />,
    },
    {
      id: 'board',
      label: 'Standings',
      icon: <Trophy className="w-5 h-5" />,
    },
    {
      id: 'history',
      label: 'History',
      icon: <HistoryIcon className="w-5 h-5" />,
    },
    {
      id: 'backup',
      label: 'Space',
      icon: <Database className="w-5 h-5" />,
    },
  ];

  return (
    <>
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-black/45 backdrop-blur-md border-b border-white/10 px-4 py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          {/* Logo & Brand */}
          <div 
            onClick={() => setActiveTab('match')}
            className="flex items-center gap-2.5 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-black border border-[#2e2e40] flex items-center justify-center p-0.5 shadow-md group-hover:scale-105 group-active:scale-95 group-hover:border-orange-500/50 group-hover:shadow-[0_0_15px_rgba(249,115,22,0.4)] transition-all">
              <img 
                src="/favicon.png" 
                alt="Shuttle & Gatorade Logo" 
                className="w-full h-full object-contain rounded-lg filter group-hover:brightness-110 transition-all" 
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-tight text-white text-base">Shuttle</span>
                <span className="text-orange-400 font-black text-base">&amp;</span>
                <span className="font-extrabold tracking-tight bg-gradient-to-r from-orange-400 via-amber-400 to-orange-500 bg-clip-text text-transparent text-base">Gatorade</span>
              </div>
              <p className="text-[10px] text-zinc-400 font-medium tracking-wider uppercase -mt-0.5">
                Badminton Bet Tracker
              </p>
            </div>
          </div>

          {/* Quick Stats Pill, Sync Status & Room Switcher */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            {/* Live Firebase Sync Pill */}
            <div
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold transition-all ${
                isSynced
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/35 text-amber-300'
              }`}
              title={
                isSynced
                  ? `Connected to Firebase Realtime DB (rooms/${roomId})`
                  : 'Offline — changes cached locally and will sync automatically on reconnect'
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isSynced
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)] animate-pulse'
                    : 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]'
                }`}
              />
              <span>{isSynced ? 'Live Synced' : 'Offline (Local Cache)'}</span>
            </div>

            {/* Compact mobile dot-only indicator */}
            <div
              className={`sm:hidden inline-flex items-center gap-1 px-2 py-1 rounded-full border text-[10px] font-bold ${
                isSynced
                  ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/35 text-amber-300'
              }`}
              title={isSynced ? 'Live Synced' : 'Offline (Local Cache)'}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  isSynced ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                }`}
              />
              <span>{isSynced ? 'Live' : 'Offline'}</span>
            </div>

            {/* Room / Court ID Pill */}
            {editingRoom ? (
              <form onSubmit={handleRoomSubmit} className="inline-flex items-center gap-1">
                <input
                  type="text"
                  autoFocus
                  maxLength={16}
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  placeholder="court-1"
                  aria-label="Room or Court ID"
                  className="w-20 bg-[#12121a] border border-sky-400/60 rounded-lg px-2 py-1 text-[11px] font-mono font-bold text-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Save Room ID"
                  className="p-1 rounded-lg bg-sky-500/20 text-sky-300 hover:bg-sky-500/30 border border-sky-400/40"
                >
                  <Check className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRoomInput(roomId);
                    setEditingRoom(false);
                  }}
                  aria-label="Cancel Room ID edit"
                  className="p-1 rounded-lg bg-white/5 text-zinc-400 hover:text-white border border-white/10"
                >
                  <X className="w-3 h-3" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setRoomInput(roomId);
                  setEditingRoom(true);
                }}
                title="Switch Room / Court ID for live multi-phone sync"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#181822] hover:bg-[#222230] border border-[#2a2a38] text-[10px] font-mono font-bold text-sky-300 transition-colors"
              >
                <span className="text-zinc-500">#</span>
                <span>{roomId}</span>
              </button>
            )}

            <button
              onClick={() => (onOpenDebts ? onOpenDebts() : setActiveTab('board'))}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                totalDebtsAmount > 0
                  ? 'bg-gradient-to-r from-orange-500/20 via-amber-500/20 to-orange-500/10 border-orange-500/50 text-orange-300 shadow-[0_0_15px_rgba(249,115,22,0.3)] hover:brightness-110 active:scale-95'
                  : 'bg-[#181822] border-[#2a2a38] text-zinc-300 hover:border-zinc-600'
              }`}
            >
              <Wine className="w-3.5 h-3.5 text-orange-400" />
              <span>{totalDebtsAmount > 0 ? `${totalDebtsAmount} Owed 🍾` : 'All Clear 🎉'}</span>
            </button>

            {/* Desktop Nav Items */}
            <nav className="hidden md:flex items-center gap-1 ml-4 tide-subcard p-1 rounded-xl border">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                
                // Vibrant color persona per tab
                const activeStyles: Record<TabType, string> = {
                  match: 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-orange-glow font-black',
                  shuffler: 'bg-gradient-to-r from-purple-600 via-violet-500 to-indigo-600 text-white shadow-purple-glow font-black',
                  board: 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-black shadow-gold-glow font-black',
                  history: 'bg-gradient-to-r from-cyan-500 via-sky-500 to-blue-600 text-white shadow-cyan-glow font-black',
                  backup: 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-emerald-glow font-black',
                };

                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all relative ${
                      isActive
                        ? activeStyles[item.id]
                        : 'text-zinc-400 hover:text-white hover:bg-[#1c1c26]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                        isActive ? 'bg-black text-white' : 'bg-orange-500 text-white'
                      }`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav 
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-black/55 backdrop-blur-md border-t border-white/10 px-2 py-1.5 pb-safe"
      >
        <div className="flex items-center justify-around max-w-lg mx-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;

            // Dedicated color styling per tab
            const mobileActiveColor: Record<TabType, { text: string; bar: string; glow: string }> = {
              match: { text: 'text-orange-400 font-black', bar: 'bg-orange-500', glow: 'shadow-orange-glow' },
              shuffler: { text: 'text-purple-400 font-black', bar: 'bg-purple-500', glow: 'shadow-purple-glow' },
              board: { text: 'text-amber-400 font-black', bar: 'bg-amber-400', glow: 'shadow-gold-glow' },
              history: { text: 'text-cyan-400 font-black', bar: 'bg-cyan-400', glow: 'shadow-cyan-glow' },
              backup: { text: 'text-emerald-400 font-black', bar: 'bg-emerald-400', glow: 'shadow-emerald-glow' },
            };

            const colors = mobileActiveColor[item.id];

            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all min-h-[48px] min-w-[56px] ${
                  isActive
                    ? colors.text
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 min-w-[16px] h-4 rounded-full bg-orange-500 text-white text-[10px] font-black flex items-center justify-center animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] mt-1 font-semibold ${isActive ? colors.text : ''}`}>
                  {item.label}
                </span>
                {isActive && (
                  <span className={`absolute bottom-0 w-8 h-0.5 rounded-full ${colors.bar} ${colors.glow}`} />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

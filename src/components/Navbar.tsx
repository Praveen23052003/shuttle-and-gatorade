import React from 'react';
import { 
  Shuffle, 
  Trophy, 
  History as HistoryIcon, 
  Database, 
  Swords, 
  Wine 
} from 'lucide-react';

export type TabType = 'match' | 'shuffler' | 'board' | 'history' | 'backup';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  pendingDebtsCount?: number;
  totalDebtsAmount: number;
  onOpenDebts?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  totalDebtsAmount,
  onOpenDebts,
}) => {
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
      <header className="sticky top-0 z-40 bg-black/55 backdrop-blur-xl border-b border-white/15 px-4 py-2.5 shadow-lg">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          {/* Logo & Brand */}
          <div 
            onClick={() => setActiveTab('match')}
            className="flex items-center gap-2.5 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-black/60 backdrop-blur-md border border-white/20 flex items-center justify-center p-0.5 shadow-md group-hover:scale-105 group-active:scale-95 group-hover:border-orange-500/50 group-hover:shadow-[0_0_15px_rgba(249,115,22,0.4)] transition-all">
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

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => (onOpenDebts ? onOpenDebts() : setActiveTab('board'))}
              className={`glass-gloss flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                totalDebtsAmount > 0
                  ? 'bg-gradient-to-r from-orange-500/35 via-amber-500/30 to-orange-500/20 border-orange-400/60 text-orange-200 shadow-[0_0_15px_rgba(249,115,22,0.3)] hover:brightness-110 active:scale-95'
                  : 'bg-white/[0.08] border-white/20 text-zinc-200 hover:bg-white/[0.14]'
              }`}
            >
              <Wine className="w-3.5 h-3.5 text-orange-400" />
              <span>{totalDebtsAmount > 0 ? `${totalDebtsAmount} Owed 🍾` : 'All Clear 🎉'}</span>
            </button>

            {/* Desktop Nav Items */}
            <nav className="hidden md:flex items-center gap-1 ml-4 glass-subpanel p-1 rounded-xl border border-white/15">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                
                // Vibrant color persona per tab
                const activeStyles: Record<TabType, string> = {
                  match: 'glass-gloss bg-gradient-to-r from-orange-500/90 to-amber-500/90 text-white shadow-orange-glow font-black',
                  shuffler: 'glass-gloss bg-gradient-to-r from-purple-600/90 via-violet-500/90 to-indigo-600/90 text-white shadow-purple-glow font-black',
                  board: 'glass-gloss bg-gradient-to-r from-amber-400/95 via-yellow-400/95 to-amber-500/95 text-black shadow-gold-glow font-black',
                  history: 'glass-gloss bg-gradient-to-r from-cyan-500/90 via-sky-500/90 to-blue-600/90 text-white shadow-cyan-glow font-black',
                  backup: 'glass-gloss bg-gradient-to-r from-emerald-500/90 to-teal-600/90 text-white shadow-emerald-glow font-black',
                };

                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all relative ${
                      isActive
                        ? activeStyles[item.id]
                        : 'text-zinc-300 hover:text-white hover:bg-white/10'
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
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-black/65 backdrop-blur-xl border-t border-white/15 px-2 py-1.5 pb-safe"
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

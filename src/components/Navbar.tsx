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
      <header className="sticky top-0 z-40 bg-[#09090b]/90 backdrop-blur-md border-b border-[#22222d] px-4 py-2.5">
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
                <span className="font-extrabold tracking-tight text-orange-500 text-base">Gatorade</span>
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
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                totalDebtsAmount > 0
                  ? 'bg-orange-500/15 border-orange-500/40 text-orange-400 hover:bg-orange-500/25'
                  : 'bg-[#181822] border-[#2a2a38] text-zinc-300'
              }`}
            >
              <Wine className="w-3.5 h-3.5" />
              <span>{totalDebtsAmount > 0 ? `${totalDebtsAmount} Owed` : 'All Clear 🎉'}</span>
            </button>

            {/* Desktop Nav Items */}
            <nav className="hidden md:flex items-center gap-1 ml-4 bg-[#121217] p-1 rounded-xl border border-[#2a2a38]">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all relative ${
                      isActive
                        ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-orange-glow font-extrabold'
                        : 'text-zinc-400 hover:text-white hover:bg-[#1c1c26]'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                        isActive ? 'bg-black text-orange-300' : 'bg-orange-500 text-white'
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
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#09090b]/95 backdrop-blur-lg border-t border-[#22222d] px-2 py-1.5 pb-safe"
      >
        <div className="flex items-center justify-around max-w-lg mx-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-all min-h-[48px] min-w-[56px] ${
                  isActive
                    ? 'text-orange-400'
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
                <span className={`text-[11px] mt-1 font-semibold ${isActive ? 'text-orange-400 font-bold' : ''}`}>
                  {item.label}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 w-8 h-0.5 bg-orange-500 rounded-full shadow-orange-glow" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

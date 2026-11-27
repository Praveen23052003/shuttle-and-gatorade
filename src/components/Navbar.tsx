import React from 'react';
import { 
  Flame, 
  Trophy, 
  History as HistoryIcon, 
  Database, 
  Swords, 
  Wine 
} from 'lucide-react';

export type TabType = 'match' | 'ledger' | 'board' | 'history' | 'backup';

interface NavbarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  pendingDebtsCount: number;
  totalDebtsAmount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  pendingDebtsCount,
  totalDebtsAmount,
}) => {
  const navItems: { id: TabType; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'match',
      label: 'Play',
      icon: <Swords className="w-5 h-5" />,
    },
    {
      id: 'ledger',
      label: 'Debts',
      icon: <Flame className="w-5 h-5" />,
      badge: pendingDebtsCount > 0 ? pendingDebtsCount : undefined,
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
      <header className="sticky top-0 z-40 bg-[#0b1410]/90 backdrop-blur-md border-b border-court-700/80 px-4 py-2.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          {/* Logo & Brand */}
          <div 
            onClick={() => setActiveTab('match')}
            className="flex items-center gap-2.5 cursor-pointer group select-none"
          >
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-black border border-court-600/60 flex items-center justify-center p-0.5 shadow-md group-hover:scale-105 group-active:scale-95 group-hover:border-orange-500/50 group-hover:shadow-[0_0_15px_rgba(251,146,60,0.4)] transition-all">
              <img 
                src="/favicon.png" 
                alt="Shuttle & Gatorade Logo" 
                className="w-full h-full object-contain rounded-lg filter group-hover:brightness-110 transition-all" 
              />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold tracking-tight text-white text-base">Shuttle</span>
                <span className="text-gator-lime font-black text-base">&amp;</span>
                <span className="font-extrabold tracking-tight text-gator-orange text-base">Gatorade</span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium tracking-wider uppercase -mt-0.5">
                Badminton Bet Tracker
              </p>
            </div>
          </div>

          {/* Quick Stats Pill */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('ledger')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold transition-all ${
                totalDebtsAmount > 0
                  ? 'bg-gator-orange/15 border-gator-orange/40 text-gator-orange hover:bg-gator-orange/25'
                  : 'bg-court-800/80 border-court-600 text-slate-300'
              }`}
            >
              <Wine className="w-3.5 h-3.5" />
              <span>{totalDebtsAmount > 0 ? `${totalDebtsAmount} Owed` : 'All Clear 🎉'}</span>
            </button>

            {/* Desktop Nav Items */}
            <nav className="hidden md:flex items-center gap-1 ml-4 bg-[#111f1a] p-1 rounded-xl border border-court-700">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all relative ${
                      isActive
                        ? 'bg-gator-lime text-black shadow-lime-glow font-extrabold'
                        : 'text-slate-300 hover:text-white hover:bg-court-750'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                    {item.badge !== undefined && (
                      <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                        isActive ? 'bg-black text-gator-lime' : 'bg-gator-orange text-black'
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
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0b1410]/95 backdrop-blur-lg border-t border-court-700/80 px-2 py-1.5 pb-safe"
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
                    ? 'text-gator-lime'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="relative">
                  {item.icon}
                  {item.badge !== undefined && (
                    <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 min-w-[16px] h-4 rounded-full bg-gator-orange text-black text-[10px] font-black flex items-center justify-center animate-pulse">
                      {item.badge}
                    </span>
                  )}
                </div>
                <span className={`text-[11px] mt-1 font-semibold ${isActive ? 'text-gator-lime font-bold' : ''}`}>
                  {item.label}
                </span>
                {isActive && (
                  <span className="absolute bottom-0 w-8 h-0.5 bg-gator-lime rounded-full shadow-lime-glow" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

import React, { useEffect, useState } from 'react';
import { Zap } from 'lucide-react';

interface SplashScreenProps {
  onFinish?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const [isFading, setIsFading] = useState(false);
  const [isMounted, setIsMounted] = useState(true);

  useEffect(() => {
    // Start fade-out after 1.35 seconds
    const fadeTimer = setTimeout(() => {
      setIsFading(true);
    }, 1350);

    // Completely unmount after fade transition (1.75s total)
    const finishTimer = setTimeout(() => {
      setIsMounted(false);
      onFinish?.();
    }, 1750);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [onFinish]);

  const handleSkip = () => {
    setIsFading(true);
    setTimeout(() => {
      setIsMounted(false);
      onFinish?.();
    }, 200);
  };

  if (!isMounted) return null;

  return (
    <div
      onClick={handleSkip}
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070d0a] cursor-pointer select-none overflow-hidden transition-all duration-400 ${
        isFading ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
      aria-label="Loading Shuttle & Gatorade"
    >
      {/* Dynamic Background Glows */}
      <div className="absolute w-[360px] h-[360px] rounded-full bg-gradient-to-tr from-orange-500/20 via-gator-lime/25 to-transparent blur-3xl pointer-events-none" />
      
      {/* Expanding Energy Rings */}
      <div className="absolute w-64 h-64 rounded-full border border-orange-500/30 animate-energy-ring pointer-events-none" />
      <div className="absolute w-80 h-80 rounded-full border border-lime-400/20 animate-energy-ring pointer-events-none [animation-delay:0.3s]" />

      {/* Main Animated Logo Container */}
      <div className="relative z-10 flex flex-col items-center">
        {/* Glow backdrop behind logo */}
        <div className="relative animate-logo-entrance">
          <div className="relative w-64 h-44 sm:w-80 sm:h-52 flex items-center justify-center overflow-hidden rounded-2xl">
            <img
              src="/logo.png"
              alt="Shuttle & Gatorade"
              className="w-full h-full object-contain filter drop-shadow-[0_0_20px_rgba(251,146,60,0.55)]"
            />
            {/* Glossy Lightning Streak */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent w-full h-full animate-lightning-streak pointer-events-none" />
          </div>
        </div>

        {/* Badge & Subtitle */}
        <div className="mt-5 flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#111f1a]/80 border border-court-600/80 text-xs font-bold text-slate-300 shadow-md animate-in fade-in zoom-in-90 duration-500 delay-300">
          <Zap className="w-3.5 h-3.5 text-orange-400 fill-orange-400 animate-pulse" />
          <span className="tracking-wider uppercase text-[11px] font-black bg-gradient-to-r from-orange-400 via-amber-300 to-lime-400 bg-clip-text text-transparent">
            Badminton Match &amp; Gatorade Bet Tracker
          </span>
        </div>

        {/* Skip hint */}
        <p className="mt-4 text-[10px] text-slate-500 font-mono tracking-widest uppercase">
          tap to start
        </p>
      </div>
    </div>
  );
};

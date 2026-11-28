import React, { useState, useMemo, useCallback, useEffect } from 'react';
import type { Player } from '../types';
import { 
  Shuffle, 
  Users, 
  Check, 
  Clock, 
  Sparkles,
  RefreshCw,
  UserCheck
} from 'lucide-react';

interface ShufflerProps {
  players: Player[];
  selectedSessionPlayerIds: string[];
  onToggleSessionPlayer: (id: string) => void;
  onSelectAllSessionPlayers: () => void;
  onClearSessionPlayers: () => void;
  onOpenRoster?: () => void;
}

interface TeamPair {
  teamIndex: number;
  teamLabel: string;
  player1: Player;
  player2: Player;
}

interface MatchLineup {
  matchIndex: number;
  title: string;
  teamA: TeamPair;
  teamB: TeamPair;
}

export const Shuffler: React.FC<ShufflerProps> = ({
  players,
  selectedSessionPlayerIds,
  onToggleSessionPlayer,
  onSelectAllSessionPlayers,
  onClearSessionPlayers,
  onOpenRoster,
}) => {
  const activePlayers = useMemo(() => players.filter((p) => !p.archived), [players]);

  // Session players present
  const sessionPlayers = useMemo(
    () => activePlayers.filter((p) => selectedSessionPlayerIds.includes(p.id)),
    [activePlayers, selectedSessionPlayerIds]
  );

  const effectivePool = useMemo(
    () => (sessionPlayers.length >= 4 ? sessionPlayers : activePlayers),
    [sessionPlayers, activePlayers]
  );

  // Local shuffle state: completely isolated so it NEVER mutates "Currently on Court"
  const [shuffledMatches, setShuffledMatches] = useState<MatchLineup[]>([]);
  const [restingPlayer, setRestingPlayer] = useState<Player | null>(null);
  const [soloTeam, setSoloTeam] = useState<TeamPair | null>(null);
  const [shuffleCount, setShuffleCount] = useState<number>(0);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);

  // Core random shuffle algorithm
  const performShuffle = useCallback(() => {
    if (effectivePool.length < 4) {
      setShuffledMatches([]);
      setRestingPlayer(null);
      setSoloTeam(null);
      return;
    }

    setIsAnimating(true);
    setTimeout(() => setIsAnimating(false), 300);

    // Randomize pool order (Fisher-Yates)
    const randomized = [...effectivePool];
    for (let i = randomized.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [randomized[i], randomized[j]] = [randomized[j], randomized[i]];
    }

    // Check for odd player (e.g. 5, 7, 9 players)
    let benchOddPlayer: Player | null = null;
    let poolToPair = randomized;

    if (randomized.length % 2 !== 0) {
      // Last person rests this round
      benchOddPlayer = randomized[randomized.length - 1];
      poolToPair = randomized.slice(0, randomized.length - 1);
    }

    // Create 2-player teams
    const teams: TeamPair[] = [];
    for (let i = 0; i < poolToPair.length; i += 2) {
      const teamNum = Math.floor(i / 2) + 1;
      teams.push({
        teamIndex: teamNum,
        teamLabel: `Team ${String.fromCharCode(64 + teamNum)}`, // Team A, Team B, Team C, etc.
        player1: poolToPair[i],
        player2: poolToPair[i + 1],
      });
    }

    // Group teams into matches (Team 1 vs Team 2 = Match 1, Team 3 vs Team 4 = Match 2, etc.)
    const matches: MatchLineup[] = [];
    let standaloneTeam: TeamPair | null = null;

    for (let m = 0; m < teams.length; m += 2) {
      const matchNum = Math.floor(m / 2) + 1;
      if (m + 1 < teams.length) {
        matches.push({
          matchIndex: matchNum,
          title: matchNum === 1 ? 'Match 1 (Upcoming Showdown)' : `Match ${matchNum} (Next in Line)`,
          teamA: teams[m],
          teamB: teams[m + 1],
        });
      } else {
        // Single team waiting for an opponent (e.g. 6 players = 3 teams, Team C is up next)
        standaloneTeam = teams[m];
      }
    }

    setShuffledMatches(matches);
    setRestingPlayer(benchOddPlayer);
    setSoloTeam(standaloneTeam);
    setShuffleCount((prev) => prev + 1);
  }, [effectivePool]);

  // Initial shuffle on mount if none yet
  useEffect(() => {
    if (shuffleCount === 0 && effectivePool.length >= 4) {
      performShuffle();
    }
  }, [shuffleCount, effectivePool.length, performShuffle]);

  return (
    <div className="max-w-xl mx-auto px-4 py-4 pb-24 md:pb-8">
      {/* 1. Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Shuffle className="w-5 h-5 text-gator-lime" />
            <span>Team Shuffler</span>
          </h1>
          <p className="text-xs text-slate-400">
            Randomly balance &amp; generate teams for present players
          </p>
        </div>

        <button
          type="button"
          onClick={performShuffle}
          disabled={effectivePool.length < 4}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-extrabold text-xs transition-all min-h-[44px] active:scale-95 shadow-lime-glow ${
            effectivePool.length < 4
              ? 'bg-court-800 text-slate-500 cursor-not-allowed border border-court-700'
              : 'bg-gradient-to-r from-gator-lime via-lime-400 to-emerald-400 text-black hover:brightness-105'
          }`}
        >
          <RefreshCw className={`w-4 h-4 ${isAnimating ? 'animate-spin' : ''}`} />
          <span>Shuffle Teams</span>
        </button>
      </div>

      {/* 2. Session Attendance Bar */}
      <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-3.5 mb-4 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gator-lime" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Players Present ({sessionPlayers.length} Active)
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={onSelectAllSessionPlayers}
              className="text-gator-lime hover:underline font-bold"
            >
              All ({activePlayers.length})
            </button>
            <span className="text-slate-600">|</span>
            <button
              type="button"
              onClick={onClearSessionPlayers}
              className="text-slate-400 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {activePlayers.map((p) => {
            const isSelected = selectedSessionPlayerIds.includes(p.id);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onToggleSessionPlayer(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 min-h-[36px] ${
                  isSelected
                    ? 'bg-gator-lime text-black font-extrabold shadow-sm'
                    : 'bg-[#0b1410] text-slate-400 border border-court-750 hover:border-court-600'
                }`}
              >
                {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                <span>{p.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Empty State if fewer than 4 players */}
      {effectivePool.length < 4 ? (
        <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-8 text-center my-6">
          <div className="w-16 h-16 rounded-2xl bg-court-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-white mb-1">Need at Least 4 Players</h3>
          <p className="text-xs text-slate-400 max-w-xs mx-auto mb-3">
            Check in at least 4 players above to randomly shuffle badminton doubles teams.
          </p>
          {onOpenRoster && (
            <button
              type="button"
              onClick={onOpenRoster}
              className="px-4 py-2 rounded-xl bg-court-800 border border-court-600 text-gator-lime text-xs font-bold hover:bg-court-750"
            >
              Manage Player Roster
            </button>
          )}
        </div>
      ) : (
        /* 4. Shuffled Teams & Matches Display */
        <div className="space-y-4">
          {/* Informational Pill */}
          <div className="flex items-center justify-between text-xs px-1 text-slate-400">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-gator-lime" />
              <span>
                Generated from <strong>{effectivePool.length} players</strong> (Shuffle #{shuffleCount})
              </span>
            </span>
            <span className="text-[11px] font-mono text-slate-500">
              Isolated from Live Court
            </span>
          </div>

          {/* Matches List */}
          {shuffledMatches.map((match) => (
            <div
              key={match.matchIndex}
              className={`bg-[#111f1a] border rounded-2xl p-4 shadow-xl transition-all ${
                match.matchIndex === 1
                  ? 'border-gator-lime/60 shadow-lime-glow/20'
                  : 'border-court-700'
              }`}
            >
              {/* Match Header */}
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-court-700/80">
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs ${
                    match.matchIndex === 1
                      ? 'bg-gator-lime text-black'
                      : 'bg-court-800 text-slate-300'
                  }`}>
                    {match.matchIndex}
                  </div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">
                    {match.title}
                  </h3>
                </div>

                <span className="text-[10px] px-2 py-0.5 rounded-full bg-court-800 text-slate-300 font-mono border border-court-700">
                  Doubles
                </span>
              </div>

              {/* Matchup Grid: Team A vs Team B */}
              <div className="grid grid-cols-2 gap-3 relative">
                {/* VS Badge Center */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-[#0b1410] border border-court-600 flex items-center justify-center text-[10px] font-black text-amber-400 shadow-md">
                  VS
                </div>

                {/* Team A */}
                <div className="bg-[#0b1410] border border-court-750 rounded-xl p-3 text-center">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-gator-lime mb-1.5 flex items-center justify-center gap-1">
                    <span>🏸 {match.teamA.teamLabel}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-black text-white bg-court-850 py-1.5 px-2 rounded-lg border border-court-750">
                      {match.teamA.player1.name}
                    </div>
                    <div className="text-xs font-black text-white bg-court-850 py-1.5 px-2 rounded-lg border border-court-750">
                      {match.teamA.player2.name}
                    </div>
                  </div>
                </div>

                {/* Team B */}
                <div className="bg-[#0b1410] border border-court-750 rounded-xl p-3 text-center">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-gator-orange mb-1.5 flex items-center justify-center gap-1">
                    <span>🏸 {match.teamB.teamLabel}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-black text-white bg-court-850 py-1.5 px-2 rounded-lg border border-court-750">
                      {match.teamB.player1.name}
                    </div>
                    <div className="text-xs font-black text-white bg-court-850 py-1.5 px-2 rounded-lg border border-court-750">
                      {match.teamB.player2.name}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Standalone Team (if odd number of teams, e.g. 6 players = 3 teams) */}
          {soloTeam && (
            <div className="bg-[#111f1a] border border-court-700 rounded-2xl p-4 shadow-md">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  {soloTeam.teamLabel} (Waiting for Opponents)
                </h3>
              </div>
              <div className="bg-[#0b1410] p-3 rounded-xl border border-court-750 flex items-center justify-around">
                <div className="text-xs font-black text-white flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-gator-lime" />
                  <span>{soloTeam.player1.name}</span>
                </div>
                <span className="text-slate-600 font-bold">&amp;</span>
                <div className="text-xs font-black text-white flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-gator-lime" />
                  <span>{soloTeam.player2.name}</span>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 text-center">
                Plays against the winner/rotation of Match 1.
              </p>
            </div>
          )}

          {/* 5. Resting / Odd Player Banner (if odd number of players, e.g. 5, 7, 9) */}
          {restingPlayer && (
            <div className="bg-gradient-to-r from-amber-500/15 via-court-800 to-amber-500/15 border border-amber-500/40 rounded-2xl p-4 shadow-lg text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 font-extrabold text-[11px] uppercase tracking-wider mb-2 border border-amber-400/30">
                <Clock className="w-3.5 h-3.5" />
                <span>Resting / Odd Player (Bench)</span>
              </div>
              <div className="text-base font-black text-white">
                👤 {restingPlayer.name}
              </div>
              <p className="text-xs text-slate-300 mt-1 max-w-sm mx-auto">
                Sitting out this round. Automatically joins the court for the next match rotation!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

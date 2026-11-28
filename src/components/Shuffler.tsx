import React, { useState, useMemo, useCallback, useEffect } from 'react';
import type { Player } from '../types';
import { 
  Shuffle, 
  Users, 
  Check, 
  Clock, 
  Sparkles,
  RefreshCw,
  UserCheck,
  UserPlus,
  X
} from 'lucide-react';

interface ShufflerProps {
  players: Player[];
  selectedSessionPlayerIds: string[];
  onToggleSessionPlayer: (id: string) => void;
  onSelectAllSessionPlayers: () => void;
  onClearSessionPlayers: () => void;
  onOpenRoster?: () => void;
  onAddPlayer?: (name: string) => boolean;
  onDeletePlayer?: (playerId: string) => boolean;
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
  onAddPlayer,
  onDeletePlayer,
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

  // Quick name adder state
  const [showQuickAdd, setShowQuickAdd] = useState<boolean>(false);
  const [quickName, setQuickName] = useState<string>('');
  const [quickAddError, setQuickAddError] = useState<string | null>(null);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed) {
      setQuickAddError('Please enter a name.');
      return;
    }

    if (onAddPlayer) {
      const success = onAddPlayer(trimmed);
      if (!success) {
        setQuickAddError('Player already exists.');
        return;
      }
    }

    setQuickName('');
    setQuickAddError(null);
    setShowQuickAdd(false);
  };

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
            <Shuffle className="w-5 h-5 text-purple-400" />
            <span>Team Shuffler</span>
          </h1>
          <p className="text-xs text-zinc-400">
            Randomly balance &amp; generate teams for present players
          </p>
        </div>

        <button
          type="button"
          onClick={performShuffle}
          disabled={effectivePool.length < 4}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-black text-xs transition-all min-h-[44px] active:scale-95 shadow-purple-glow ${
            effectivePool.length < 4
              ? 'bg-[#181822] text-zinc-500 cursor-not-allowed border border-[#2a2a38]'
              : 'bg-gradient-to-r from-purple-600 via-violet-500 to-pink-500 text-white hover:brightness-110'
          }`}
        >
          <RefreshCw className={`w-4 h-4 ${isAnimating ? 'animate-spin' : ''}`} />
          <span>Shuffle Teams 🔀</span>
        </button>
      </div>

      {/* 2. Session Attendance Bar with Name Adder */}
      <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl p-3.5 mb-4 shadow-xl">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-orange-400" />
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              Players Present ({sessionPlayers.length} Active)
            </span>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            {onAddPlayer && !showQuickAdd && (
              <button
                type="button"
                onClick={() => {
                  setQuickAddError(null);
                  setShowQuickAdd(true);
                }}
                className="flex items-center gap-1 text-orange-400 hover:text-orange-300 font-extrabold bg-[#1c1c26] hover:bg-[#252534] px-2.5 py-1 rounded-lg border border-orange-500/30 transition-all active:scale-95 shadow-sm"
                title="Add a new player to roster and attendance"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>+ Add Name</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSelectAllSessionPlayers}
              className="text-orange-400 hover:underline font-bold"
            >
              All ({activePlayers.length})
            </button>
            <span className="text-zinc-600">|</span>
            <button
              type="button"
              onClick={onClearSessionPlayers}
              className="text-zinc-400 hover:text-white"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Inline Quick Add Form */}
        {showQuickAdd && (
          <form onSubmit={handleQuickAddSubmit} className="mb-3 p-2.5 rounded-xl bg-[#0d0d12] border border-orange-500/40 animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={quickName}
                onChange={(e) => {
                  setQuickName(e.target.value);
                  setQuickAddError(null);
                }}
                placeholder="Enter player name (e.g. Ramesh)..."
                className="flex-1 bg-[#181822] border border-[#2e2e40] rounded-xl px-3 py-1.5 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-orange-500 min-h-[38px]"
              />
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 hover:brightness-110 text-white font-extrabold text-xs shadow-md transition-all active:scale-95 min-h-[38px]"
              >
                Add &amp; Check In
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowQuickAdd(false);
                  setQuickName('');
                  setQuickAddError(null);
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[#1e1e28] text-zinc-400 hover:text-white text-xs min-h-[38px] transition-colors"
              >
                Cancel
              </button>
            </div>
            {quickAddError && (
              <p className="text-[11px] text-red-400 mt-1.5 font-medium pl-1">
                {quickAddError}
              </p>
            )}
          </form>
        )}

        {/* Player Chips with Delete Button */}
        <div className="flex flex-wrap gap-2">
          {activePlayers.map((p) => {
            const isSelected = selectedSessionPlayerIds.includes(p.id);
            return (
              <div
                key={p.id}
                className={`group relative inline-flex items-center rounded-xl transition-all shadow-sm ${
                  isSelected
                    ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white font-black shadow-orange-glow'
                    : 'bg-[#14141c] text-zinc-300 border border-[#2a2a38] hover:border-[#3b3b4f] hover:text-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleSessionPlayer(p.id)}
                  className="px-3 py-1.5 text-xs font-bold flex items-center gap-1.5 min-h-[36px]"
                  title={isSelected ? `Checked in: Click to check out ${p.name}` : `Click to check in ${p.name}`}
                >
                  {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  <span>{p.name}</span>
                </button>

                {onDeletePlayer && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeletePlayer(p.id);
                    }}
                    className={`pr-2.5 pl-1 py-1 text-xs opacity-70 hover:opacity-100 transition-all flex items-center justify-center ${
                      isSelected
                        ? 'text-white/80 hover:text-white hover:bg-black/20 rounded-r-xl min-h-[36px]'
                        : 'text-zinc-500 hover:text-red-400 hover:bg-red-950/30 rounded-r-xl min-h-[36px]'
                    }`}
                    title={`Delete / remove ${p.name} from attendance`}
                    aria-label={`Delete ${p.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. Empty State if fewer than 4 players */}
      {effectivePool.length < 4 ? (
        <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl p-8 text-center my-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl bg-[#181822] text-zinc-400 flex items-center justify-center mx-auto mb-3">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-lg font-extrabold text-white mb-1">Need at Least 4 Players</h3>
          <p className="text-xs text-zinc-400 max-w-xs mx-auto mb-3">
            Check in at least 4 players above to randomly shuffle badminton doubles teams.
          </p>
          {onOpenRoster && (
            <button
              type="button"
              onClick={onOpenRoster}
              className="px-4 py-2 rounded-xl bg-[#1c1c26] border border-[#2a2a38] text-orange-400 text-xs font-bold hover:bg-[#252534] transition-all"
            >
              Manage Player Roster
            </button>
          )}
        </div>
      ) : (
        /* 4. Shuffled Teams & Matches Display */
        <div className="space-y-4">
          {/* Informational Pill */}
          <div className="flex items-center justify-between text-xs px-1 text-zinc-400">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
              <span>
                Generated from <strong>{effectivePool.length} players</strong> (Shuffle #{shuffleCount})
              </span>
            </span>
            <span className="text-[11px] font-mono text-zinc-500">
              Isolated from Live Court
            </span>
          </div>

          {/* Matches List */}
          {shuffledMatches.map((match) => (
            <div
              key={match.matchIndex}
              className={`bg-[#121217] border rounded-2xl p-4 shadow-xl transition-all ${
                match.matchIndex === 1
                  ? 'border-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.2)]'
                  : 'border-[#2a2a38]'
              }`}
            >
              {/* Match Header */}
              <div className="flex items-center justify-between mb-3 pb-2.5 border-b border-[#22222e]">
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-black text-xs ${
                    match.matchIndex === 1
                      ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-purple-glow'
                      : 'bg-[#181822] text-zinc-300'
                  }`}>
                    {match.matchIndex}
                  </div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-white">
                    {match.title}
                  </h3>
                </div>

                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#181822] text-purple-300 font-mono border border-purple-500/30">
                  Doubles
                </span>
              </div>

              {/* Matchup Grid: Team A (Sky Blue) vs Team B (Sunset Orange) */}
              <div className="grid grid-cols-2 gap-3 relative">
                {/* VS Badge Center */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 border border-amber-300 flex items-center justify-center text-[10px] font-black text-black shadow-gold-glow">
                  VS
                </div>

                {/* Team A */}
                <div className="bg-gradient-to-b from-cyan-950/20 to-[#0d0d12] border border-cyan-500/30 rounded-xl p-3 text-center">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-400 mb-1.5 flex items-center justify-center gap-1">
                    <span>🏸 {match.teamA.teamLabel}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-black text-white bg-[#15151c] py-1.5 px-2 rounded-lg border border-[#232330]">
                      {match.teamA.player1.name}
                    </div>
                    <div className="text-xs font-black text-white bg-[#15151c] py-1.5 px-2 rounded-lg border border-[#232330]">
                      {match.teamA.player2.name}
                    </div>
                  </div>
                </div>

                {/* Team B */}
                <div className="bg-gradient-to-b from-orange-950/20 to-[#0d0d12] border border-orange-500/30 rounded-xl p-3 text-center">
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-orange-400 mb-1.5 flex items-center justify-center gap-1">
                    <span>🏸 {match.teamB.teamLabel}</span>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs font-black text-white bg-[#15151c] py-1.5 px-2 rounded-lg border border-[#232330]">
                      {match.teamB.player1.name}
                    </div>
                    <div className="text-xs font-black text-white bg-[#15151c] py-1.5 px-2 rounded-lg border border-[#232330]">
                      {match.teamB.player2.name}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}

          {/* Standalone Team (if odd number of teams, e.g. 6 players = 3 teams) */}
          {soloTeam && (
            <div className="bg-[#121217] border border-[#2a2a38] rounded-2xl p-4 shadow-md">
              <div className="flex items-center gap-2 mb-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                  {soloTeam.teamLabel} (Waiting for Opponents)
                </h3>
              </div>
              <div className="bg-[#0d0d12] p-3 rounded-xl border border-[#22222e] flex items-center justify-around">
                <div className="text-xs font-black text-white flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-orange-400" />
                  <span>{soloTeam.player1.name}</span>
                </div>
                <span className="text-zinc-600 font-bold">&amp;</span>
                <div className="text-xs font-black text-white flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-orange-400" />
                  <span>{soloTeam.player2.name}</span>
                </div>
              </div>
              <p className="text-[11px] text-zinc-400 mt-2 text-center">
                Plays against the winner/rotation of Match 1.
              </p>
            </div>
          )}

          {/* 5. Resting / Odd Player Banner (if odd number of players, e.g. 5, 7, 9) */}
          {restingPlayer && (
            <div className="bg-gradient-to-r from-orange-500/10 via-[#181822] to-orange-500/10 border border-orange-500/30 rounded-2xl p-4 shadow-lg text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/20 text-orange-300 font-extrabold text-[11px] uppercase tracking-wider mb-2 border border-orange-500/30">
                <Clock className="w-3.5 h-3.5" />
                <span>Resting / Odd Player (Bench)</span>
              </div>
              <div className="text-base font-black text-white">
                👤 {restingPlayer.name}
              </div>
              <p className="text-xs text-zinc-300 mt-1 max-w-sm mx-auto">
                Sitting out this round. Automatically joins the court for the next match rotation!
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

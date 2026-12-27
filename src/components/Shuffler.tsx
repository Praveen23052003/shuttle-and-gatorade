import React, { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import type {
  Match,
  Player,
  ShuffledMatchLineup,
  ShuffledTeamPair,
  ShufflerState,
} from '../types';
import {
  computePlayerPlayHistory,
  evaluateTeamPriorities,
  getPlayerHistory,
} from '../utils/courtPriority';
import { 
  Shuffle, 
  Users, 
  Check, 
  Clock, 
  Sparkles,
  RefreshCw,
  UserCheck,
  UserPlus,
  X,
  Trophy,
  Flame,
  RotateCcw,
} from 'lucide-react';

interface ShufflerProps {
  players: Player[];
  matches: Match[];
  selectedSessionPlayerIds: string[];
  onToggleSessionPlayer: (id: string) => void;
  onSelectAllSessionPlayers: () => void;
  onClearSessionPlayers: () => void;
  shufflerState: ShufflerState;
  onUpdateShufflerState: (updater: ShufflerState | ((prev: ShufflerState) => ShufflerState)) => void;
  onOpenRoster?: () => void;
  onAddPlayer?: (name: string) => boolean;
  onDeletePlayer?: (playerId: string) => boolean;
}

/** Unbiased random integer in [0, max) backed by crypto.getRandomValues */
function secureRandomInt(max: number): number {
  if (max <= 1) return 0;
  if (typeof window !== 'undefined' && window.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / max) * max;
    let rand: number;
    do {
      window.crypto.getRandomValues(arr);
      rand = arr[0];
    } while (rand >= limit);
    return rand % max;
  }
  return Math.floor(Math.random() * max);
}

/** Multi-pass cryptographic Fisher-Yates shuffle */
function cryptoShuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let pass = 0; pass < 2; pass++) {
    for (let i = result.length - 1; i > 0; i--) {
      const j = secureRandomInt(i + 1);
      [result[i], result[j]] = [result[j], result[i]];
    }
  }
  return result;
}

function makePairKey(id1: string, id2: string): string {
  return id1 < id2 ? `${id1}|${id2}` : `${id2}|${id1}`;
}

function makeMatchupKey(pairKeyA: string, pairKeyB: string): string {
  return pairKeyA < pairKeyB ? `${pairKeyA}#${pairKeyB}` : `${pairKeyB}#${pairKeyA}`;
}

export const Shuffler: React.FC<ShufflerProps> = ({
  players,
  matches,
  selectedSessionPlayerIds,
  onToggleSessionPlayer,
  onSelectAllSessionPlayers,
  onClearSessionPlayers,
  shufflerState,
  onUpdateShufflerState,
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

  const { shuffledMatches, restingPlayer, soloTeam, shuffleCount, courtToss } = shufflerState;
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [isCoinFlipping, setIsCoinFlipping] = useState<boolean>(false);
  const [flipKey, setFlipKey] = useState<number>(0);
  const [selectedTossLabels, setSelectedTossLabels] = useState<string[]>([]);
  const coinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (coinTimerRef.current !== null) {
        window.clearTimeout(coinTimerRef.current);
      }
    };
  }, []);

  const playHistory = useMemo(() => computePlayerPlayHistory(matches), [matches]);

  // All teams generated in the current shuffle (works for 2, 3, 4, 5+ teams)
  const allShuffledTeams = useMemo(() => {
    const list: ShuffledTeamPair[] = [];
    for (const m of shuffledMatches) {
      list.push(m.teamA, m.teamB);
    }
    if (soloTeam) {
      list.push(soloTeam);
    }
    return list.sort((a, b) => a.teamIndex - b.teamIndex);
  }, [shuffledMatches, soloTeam]);

  // Individual-first priority evaluation based on match history & 2-in-a-row streaks
  const priorityEval = useMemo(
    () => evaluateTeamPriorities(allShuffledTeams, matches),
    [allShuffledTeams, matches]
  );

  // Active toss result scoped to the current shuffle
  const activeToss = courtToss?.shuffleCount === shuffleCount ? courtToss : undefined;

  const chosenTeamInfos = useMemo(() => {
    const picked = [...priorityEval.lockedTeams];
    const pickedSet = new Set(picked.map((t) => t.team.teamLabel));

    if (activeToss?.selectedTeamLabels?.length) {
      for (const lbl of activeToss.selectedTeamLabels) {
        if (picked.length >= 2) break;
        if (pickedSet.has(lbl)) continue;
        const found = priorityEval.tiedTeams.find((t) => t.team.teamLabel === lbl);
        if (found) {
          picked.push(found);
          pickedSet.add(lbl);
        }
      }
    }
    return picked;
  }, [priorityEval, activeToss]);

  const remainingOpenSlots = Math.max(0, 2 - chosenTeamInfos.length);

  const remainingTiedInfos = useMemo(() => {
    const chosenSet = new Set(chosenTeamInfos.map((t) => t.team.teamLabel));
    return priorityEval.tiedTeams.filter((t) => !chosenSet.has(t.team.teamLabel));
  }, [priorityEval.tiedTeams, chosenTeamInfos]);

  // Which 2 teams are currently assigned to Heads & Tails
  const tossPair = useMemo(() => {
    if (remainingOpenSlots > 0 && remainingTiedInfos.length >= 2) {
      const validCustom = selectedTossLabels
        .map((lbl) => remainingTiedInfos.find((t) => t.team.teamLabel === lbl))
        .filter((t): t is NonNullable<typeof t> => Boolean(t));

      if (validCustom.length === 2) {
        return {
          mode: 'slot_pick' as const,
          heads: validCustom[0],
          tails: validCustom[1],
        };
      }
      return {
        mode: 'slot_pick' as const,
        heads: remainingTiedInfos[0],
        tails: remainingTiedInfos[1],
      };
    }

    if (chosenTeamInfos.length === 2) {
      return {
        mode: 'serve_first' as const,
        heads: chosenTeamInfos[0],
        tails: chosenTeamInfos[1],
      };
    }

    return null;
  }, [remainingOpenSlots, remainingTiedInfos, selectedTossLabels, chosenTeamInfos]);

  const handleToggleTossContender = (teamLabel: string) => {
    if (isCoinFlipping || remainingTiedInfos.length < 3) return;
    setSelectedTossLabels((prev) => {
      const validPrev = prev.filter((lbl) =>
        remainingTiedInfos.some((t) => t.team.teamLabel === lbl)
      );
      if (validPrev.includes(teamLabel)) {
        return validPrev.filter((lbl) => lbl !== teamLabel);
      }
      if (validPrev.length >= 2) {
        return [validPrev[1], teamLabel];
      }
      return [...validPrev, teamLabel];
    });
  };

  const handleCoinFlip = () => {
    if (!tossPair || isCoinFlipping) return;
    setIsCoinFlipping(true);
    setFlipKey((k) => k + 1);

    const flipOutcome: 'heads' | 'tails' = secureRandomInt(2) === 0 ? 'heads' : 'tails';
    const winner = flipOutcome === 'heads' ? tossPair.heads : tossPair.tails;

    if (coinTimerRef.current !== null) {
      window.clearTimeout(coinTimerRef.current);
    }

    coinTimerRef.current = window.setTimeout(() => {
      setIsCoinFlipping(false);
      onUpdateShufflerState((prev) => {
        const currentSelected =
          prev.courtToss?.shuffleCount === prev.shuffleCount
            ? [...prev.courtToss.selectedTeamLabels]
            : [];

        const nextSelected =
          tossPair.mode === 'slot_pick' && !currentSelected.includes(winner.team.teamLabel)
            ? [...currentSelected, winner.team.teamLabel]
            : currentSelected;

        // If only 1 tied team remains after filling slot 1 and 1 slot is still open, auto-lock it?
        // Only if remainingTiedInfos after this winner has length === remainingOpenSlots - 1.
        if (tossPair.mode === 'slot_pick') {
          const lockedSet = new Set([
            ...priorityEval.lockedTeams.map((t) => t.team.teamLabel),
            ...nextSelected,
          ]);
          const leftTied = priorityEval.tiedTeams.filter(
            (t) => !lockedSet.has(t.team.teamLabel)
          );
          const slotsLeft = 2 - lockedSet.size;
          if (slotsLeft > 0 && leftTied.length === slotsLeft) {
            for (const lt of leftTied) {
              nextSelected.push(lt.team.teamLabel);
            }
          }
        }

        return {
          ...prev,
          courtToss: {
            shuffleCount: prev.shuffleCount,
            selectedTeamLabels: nextSelected,
            lastFlip: flipOutcome,
            headsLabel: tossPair.heads.team.teamLabel,
            tailsLabel: tossPair.tails.team.teamLabel,
            winnerLabel: winner.team.teamLabel,
            mode: tossPair.mode,
            flippedAt: Date.now(),
          },
        };
      });
      setSelectedTossLabels([]);
    }, 850);
  };

  const handleQuickDrawBoth = () => {
    if (isCoinFlipping || remainingOpenSlots <= 0 || remainingTiedInfos.length < 2) return;
    setIsCoinFlipping(true);
    setFlipKey((k) => k + 1);

    const pool = cryptoShuffle(remainingTiedInfos);
    const drawn = pool.slice(0, remainingOpenSlots);
    const flipOutcome: 'heads' | 'tails' = secureRandomInt(2) === 0 ? 'heads' : 'tails';

    if (coinTimerRef.current !== null) {
      window.clearTimeout(coinTimerRef.current);
    }

    coinTimerRef.current = window.setTimeout(() => {
      setIsCoinFlipping(false);
      onUpdateShufflerState((prev) => {
        const currentSelected =
          prev.courtToss?.shuffleCount === prev.shuffleCount
            ? [...prev.courtToss.selectedTeamLabels]
            : [];
        const nextSelected = [...currentSelected];
        for (const d of drawn) {
          if (!nextSelected.includes(d.team.teamLabel)) {
            nextSelected.push(d.team.teamLabel);
          }
        }
        return {
          ...prev,
          courtToss: {
            shuffleCount: prev.shuffleCount,
            selectedTeamLabels: nextSelected,
            lastFlip: flipOutcome,
            headsLabel: drawn[0]?.team.teamLabel,
            tailsLabel: drawn[1]?.team.teamLabel,
            winnerLabel: drawn.map((d) => d.team.teamLabel).join(' & '),
            mode: 'slot_pick',
            flippedAt: Date.now(),
          },
        };
      });
      setSelectedTossLabels([]);
    }, 850);
  };

  const handleResetToss = () => {
    if (isCoinFlipping) return;
    setSelectedTossLabels([]);
    onUpdateShufflerState((prev) => ({
      ...prev,
      courtToss: undefined,
    }));
  };

  // Core unbiased cryptographic shuffle with anti-repeat partner & history-aware bench rotation
  const performShuffle = useCallback(() => {
    if (effectivePool.length < 4) {
      onUpdateShufflerState((prev) => ({
        ...prev,
        shuffledMatches: [],
        restingPlayer: null,
        soloTeam: null,
        courtToss: undefined,
      }));
      return;
    }

    setIsAnimating(true);
    setSelectedTossLabels([]);
    setTimeout(() => setIsAnimating(false), 300);

    onUpdateShufflerState((prev) => {
      const prevPairSet = new Set(prev.lastPairKeys);
      const prevMatchupSet = new Set(prev.lastMatchupKeys);

      // 1. Handle odd player count fairly using bench rotation + individual match history
      let benchOddPlayer: Player | null = null;
      let poolToPair = [...effectivePool];
      let nextRecentBenchIds = [...prev.recentBenchIds];

      if (poolToPair.length % 2 !== 0) {
        let eligibleBench = poolToPair.filter((p) => !nextRecentBenchIds.includes(p.id));
        if (eligibleBench.length === 0) {
          // Cycle complete: reset cycle while avoiding the exact last bench player
          const lastBenchId = prev.restingPlayer?.id;
          nextRecentBenchIds = [];
          eligibleBench = poolToPair.filter((p) => p.id !== lastBenchId);
          if (eligibleBench.length === 0) eligibleBench = poolToPair;
        }

        // Prefer resting players who played 2+ in a row or have the most matches played
        const scoredBench = eligibleBench.map((p) => {
          const hist = getPlayerHistory(playHistory.byPlayer, p.id);
          return {
            player: p,
            streakBoost: hist.consecutiveRecent >= 2 ? 1 : 0,
            matchesPlayed: hist.matchesPlayed,
          };
        });
        const maxStreakBoost = Math.max(...scoredBench.map((s) => s.streakBoost));
        const streakPool = scoredBench.filter((s) => s.streakBoost === maxStreakBoost);
        const maxMatches = Math.max(...streakPool.map((s) => s.matchesPlayed));
        const finalBenchPool = streakPool.filter((s) => s.matchesPlayed === maxMatches);

        benchOddPlayer = finalBenchPool[secureRandomInt(finalBenchPool.length)].player;
        nextRecentBenchIds.push(benchOddPlayer.id);
        poolToPair = poolToPair.filter((p) => p.id !== benchOddPlayer!.id);
      } else {
        nextRecentBenchIds = [];
      }

      // 2. Sample multiple cryptographic shuffles and pick randomly among the most novel ones
      interface Candidate {
        matches: ShuffledMatchLineup[];
        standaloneTeam: ShuffledTeamPair | null;
        pairKeys: string[];
        matchupKeys: string[];
        penalty: number;
      }

      const candidates: Candidate[] = [];
      const sampleCount = 48;

      for (let c = 0; c < sampleCount; c++) {
        const randomized = cryptoShuffle(poolToPair);
        const teams: ShuffledTeamPair[] = [];
        const pairKeys: string[] = [];

        for (let i = 0; i < randomized.length; i += 2) {
          const teamNum = Math.floor(i / 2) + 1;
          const p1 = randomized[i];
          const p2 = randomized[i + 1];
          pairKeys.push(makePairKey(p1.id, p2.id));
          teams.push({
            teamIndex: teamNum,
            teamLabel: `Team ${String.fromCharCode(64 + teamNum)}`,
            player1: p1,
            player2: p2,
          });
        }

        const matches: ShuffledMatchLineup[] = [];
        const matchupKeys: string[] = [];
        let standaloneTeam: ShuffledTeamPair | null = null;

        for (let m = 0; m < teams.length; m += 2) {
          const matchNum = Math.floor(m / 2) + 1;
          if (m + 1 < teams.length) {
            const pkA = makePairKey(teams[m].player1.id, teams[m].player2.id);
            const pkB = makePairKey(teams[m + 1].player1.id, teams[m + 1].player2.id);
            matchupKeys.push(makeMatchupKey(pkA, pkB));

            matches.push({
              matchIndex: matchNum,
              title: matchNum === 1 ? 'Match 1 (Upcoming Showdown)' : `Match ${matchNum} (Next in Line)`,
              teamA: teams[m],
              teamB: teams[m + 1],
            });
          } else {
            standaloneTeam = teams[m];
          }
        }

        let penalty = 0;
        for (const pk of pairKeys) {
          if (prevPairSet.has(pk)) penalty += 4;
        }
        for (const mk of matchupKeys) {
          if (prevMatchupSet.has(mk)) penalty += 10;
        }

        candidates.push({ matches, standaloneTeam, pairKeys, matchupKeys, penalty });
      }

      const minPenalty = Math.min(...candidates.map((cand) => cand.penalty));
      const bestCandidates = candidates.filter((cand) => cand.penalty === minPenalty);
      const chosen = bestCandidates[secureRandomInt(bestCandidates.length)];

      return {
        shuffledMatches: chosen.matches,
        restingPlayer: benchOddPlayer,
        soloTeam: chosen.standaloneTeam,
        shuffleCount: prev.shuffleCount + 1,
        lastPairKeys: chosen.pairKeys,
        lastMatchupKeys: chosen.matchupKeys,
        recentBenchIds: nextRecentBenchIds,
        courtToss: undefined,
      };
    });
  }, [effectivePool, onUpdateShufflerState, playHistory.byPlayer]);

  // Initial shuffle on first visit if none generated yet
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
      <div className="tide-card border rounded-2xl p-3.5 mb-4">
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
              className={`tide-card border rounded-2xl p-4 transition-all ${
                match.matchIndex === 1
                  ? 'border-purple-400/55 shadow-[0_0_20px_rgba(168,85,247,0.2)]'
                  : ''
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
            <div className="tide-card border rounded-2xl p-4">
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

          {/* 6. Who Plays First on Court? (Individual Match Priority + 2-in-a-Row Rest + Coin Toss) */}
          {allShuffledTeams.length >= 2 && (
            <div className="tide-card border border-amber-400/40 rounded-2xl p-4 shadow-[0_0_24px_rgba(245,158,11,0.14)]">
              {/* Card Header */}
              <div className="flex items-start justify-between gap-2 mb-3 pb-2.5 border-b border-[#22222e]">
                <div>
                  <h3 className="text-sm font-black text-white flex items-center gap-2 tracking-tight">
                    <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>Who Plays First on Court</span>
                  </h3>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
                    Ranked by individual matches played &amp; 2-in-a-row streak from history
                  </p>
                </div>
                <span className="shrink-0 text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-mono font-bold border border-amber-500/30">
                  {allShuffledTeams.length} Teams{restingPlayer ? ' + 1 Odd' : ''}
                </span>
              </div>

              {/* Selected Matchup Preview */}
              <div className="grid grid-cols-2 gap-2.5 relative mb-3.5">
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 border border-amber-200 flex items-center justify-center text-[10px] font-black text-black shadow-gold-glow">
                  VS
                </div>

                {[0, 1].map((slotIdx) => {
                  const chosen = chosenTeamInfos[slotIdx];
                  const isTeamA = slotIdx === 0;
                  return (
                    <div
                      key={slotIdx}
                      className={`rounded-xl p-3 text-center border transition-all ${
                        chosen
                          ? isTeamA
                            ? 'bg-gradient-to-b from-emerald-950/35 to-[#0d0d12] border-emerald-400/50'
                            : 'bg-gradient-to-b from-sky-950/35 to-[#0d0d12] border-sky-400/50'
                          : 'bg-[#0d0d12]/80 border-dashed border-amber-500/45'
                      }`}
                    >
                      {chosen ? (
                        <>
                          <div
                            className={`text-[10px] font-black uppercase tracking-wider mb-1 ${
                              isTeamA ? 'text-emerald-400' : 'text-sky-400'
                            }`}
                          >
                            🏸 {chosen.team.teamLabel}
                          </div>
                          <div className="text-xs font-black text-white leading-snug">
                            {chosen.team.player1.name} &amp; {chosen.team.player2.name}
                          </div>
                          <div className="text-[10px] text-zinc-400 mt-1 font-mono">
                            ({chosen.p1History.matchesPlayed}M / {chosen.p2History.matchesPlayed}M)
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-[10px] font-black uppercase tracking-wider text-amber-400 mb-1">
                            Court Slot {slotIdx + 1}
                          </div>
                          <div className="text-xs font-extrabold text-amber-200">
                            TBD — Coin Toss
                          </div>
                          <div className="text-[10px] text-zinc-500 mt-1">
                            Flip coin below
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Odd Player Bench Info */}
              {restingPlayer && (
                <div className="mb-3 px-3 py-2 rounded-xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-orange-200 font-bold truncate">
                    Odd Bench: <span className="text-white">{restingPlayer.name}</span>
                  </span>
                  <span className="shrink-0 font-mono text-orange-300 font-bold">
                    {getPlayerHistory(playHistory.byPlayer, restingPlayer.id).matchesPlayed}M played
                    {getPlayerHistory(playHistory.byPlayer, restingPlayer.id).consecutiveRecent >= 2
                      ? ' • 2-in-row'
                      : ''}
                  </span>
                </div>
              )}

              {/* Individual Priority Breakdown List (All Teams) */}
              <div className="space-y-2 mb-4">
                {priorityEval.allTeams.map((info) => {
                  const isChosen = chosenTeamInfos.some(
                    (c) => c.team.teamLabel === info.team.teamLabel
                  );
                  const isStillTied =
                    !isChosen && info.status === 'tied' && remainingOpenSlots > 0;
                  const isWaiting = !isChosen && !isStillTied;
                  const isLostToss =
                    !isChosen && info.status === 'tied' && remainingOpenSlots === 0;
                  const isSelectedForToss =
                    isStillTied &&
                    remainingTiedInfos.length >= 3 &&
                    tossPair?.mode === 'slot_pick' &&
                    (tossPair.heads.team.teamLabel === info.team.teamLabel ||
                      tossPair.tails.team.teamLabel === info.team.teamLabel);

                  return (
                    <div
                      key={info.team.teamLabel}
                      onClick={
                        isStillTied && remainingTiedInfos.length >= 3
                          ? () => handleToggleTossContender(info.team.teamLabel)
                          : undefined
                      }
                      className={`rounded-xl p-2.5 border transition-all ${
                        isChosen
                          ? 'bg-emerald-500/12 border-emerald-500/45'
                          : isStillTied
                            ? isSelectedForToss
                              ? 'bg-amber-500/18 border-amber-400/75 cursor-pointer'
                              : 'bg-amber-500/8 border-amber-500/35 hover:border-amber-400/65 cursor-pointer'
                            : info.played2InRowSamePair || info.bothPlayed2InRow
                              ? 'bg-rose-950/30 border-rose-500/40'
                              : 'bg-[#0d0d12]/80 border-[#262634]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-black text-white">
                            {info.team.teamLabel}
                          </span>
                          <span className="text-[10px] text-zinc-200/90 drop-shadow-sm truncate">
                            {info.played2InRowSamePair
                              ? 'Played last 2 together'
                              : info.bothPlayed2InRow
                                ? 'Both played 2+ in row'
                                : isLostToss
                                  ? 'Next in line (after toss)'
                                  : isChosen &&
                                      !priorityEval.lockedTeams.some(
                                        (l) => l.team.teamLabel === info.team.teamLabel
                                      )
                                    ? 'Won Coin Toss'
                                    : info.reason}
                          </span>
                        </div>

                        <span
                          className={`shrink-0 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                            isChosen
                              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                              : isStillTied
                                ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                                : info.played2InRowSamePair || info.bothPlayed2InRow
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                                  : 'bg-zinc-800/80 text-zinc-400 border-zinc-600/40'
                          }`}
                        >
                          {isChosen
                            ? 'On Court'
                            : isStillTied
                              ? isSelectedForToss
                                ? 'In Toss'
                                : 'Tied — Toss'
                              : info.played2InRowSamePair || info.bothPlayed2InRow
                                ? '2-Row Rest'
                                : isWaiting
                                  ? 'Waiting'
                                  : 'Waiting'}
                        </span>
                      </div>

                      {/* Individual Player Chips */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {[
                          { player: info.team.player1, hist: info.p1History },
                          { player: info.team.player2, hist: info.p2History },
                        ].map(({ player, hist }) => (
                          <div
                            key={player.id}
                            className="flex items-center justify-between gap-1 bg-[#14141d] border border-[#242433] rounded-lg px-2 py-1 text-[11px]"
                          >
                            <span className="font-bold text-zinc-100 truncate">
                              {player.name}
                            </span>
                            <span className="shrink-0 flex items-center gap-1 font-mono text-[10px]">
                              <span
                                className={
                                  hist.matchesPlayed === 0
                                    ? 'text-emerald-400 font-black'
                                    : 'text-zinc-300 font-bold'
                                }
                              >
                                {hist.matchesPlayed}M
                              </span>
                              {hist.consecutiveRecent >= 2 && (
                                <span
                                  className="inline-flex items-center text-rose-400 font-black"
                                  title={`Played ${hist.consecutiveRecent} matches in a row`}
                                >
                                  <Flame className="w-3 h-3" />
                                  {hist.consecutiveRecent}
                                </span>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Interactive Coin Toss Section */}
              <div className="rounded-2xl bg-gradient-to-b from-amber-500/10 to-[#0b0b12] border border-amber-400/35 p-3.5 text-center">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    {tossPair?.mode === 'slot_pick'
                      ? priorityEval.allZeroMatches
                        ? '🪙 Opening Match Coin Toss (All 0M)'
                        : '🪙 Tie-Breaker Coin Toss'
                      : '🪙 Coin Toss (Serve / First Side)'}
                  </span>
                  {activeToss && (
                    <button
                      type="button"
                      onClick={handleResetToss}
                      disabled={isCoinFlipping}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-zinc-400 hover:text-white transition-colors"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset
                    </button>
                  )}
                </div>

                {tossPair && (
                  <p className="text-[11px] text-zinc-300 mb-3">
                    {tossPair.mode === 'slot_pick' && remainingTiedInfos.length >= 3 && (
                      <span className="block text-[10px] text-amber-200/80 mb-1">
                        Tap any 2 tied teams above to toss head-to-head, or Quick Draw below!
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5 flex-wrap justify-center">
                      <span className="px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold">
                        HEADS: {tossPair.heads.team.teamLabel}
                      </span>
                      <span className="text-zinc-500 font-bold">vs</span>
                      <span className="px-2 py-0.5 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 font-bold">
                        TAILS: {tossPair.tails.team.teamLabel}
                      </span>
                    </span>
                  </p>
                )}

                {/* Animated Coin */}
                <div className="flex flex-col items-center justify-center my-2">
                  <button
                    type="button"
                    onClick={handleCoinFlip}
                    disabled={!tossPair || isCoinFlipping}
                    aria-label="Toss Coin"
                    className="group relative focus:outline-none disabled:cursor-not-allowed"
                  >
                    <div
                      key={flipKey}
                      className={`w-20 h-20 rounded-full flex flex-col items-center justify-center font-black border-4 shadow-[0_0_25px_rgba(245,158,11,0.45)] transition-transform ${
                        isCoinFlipping ? 'animate-coin-flip' : 'group-hover:scale-105 group-active:scale-95'
                      } ${
                        activeToss?.lastFlip === 'tails' && !isCoinFlipping
                          ? 'bg-gradient-to-br from-sky-300 via-cyan-500 to-blue-600 border-sky-200 text-slate-950 shadow-[0_0_25px_rgba(56,189,248,0.45)]'
                          : 'bg-gradient-to-br from-yellow-200 via-amber-400 to-orange-500 border-amber-100 text-amber-950'
                      }`}
                    >
                      <span className="text-xl leading-none">
                        {isCoinFlipping ? '🪙' : activeToss?.lastFlip === 'tails' ? 'T' : 'H'}
                      </span>
                      <span className="text-[10px] tracking-widest uppercase mt-0.5">
                        {isCoinFlipping
                          ? 'FLIP!'
                          : activeToss?.lastFlip
                            ? activeToss.lastFlip.toUpperCase()
                            : 'TOSS'}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Result Banner */}
                {activeToss?.lastFlip && !isCoinFlipping && (
                  <div className="mt-2.5 mb-2.5 py-2 px-3 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs font-extrabold text-emerald-200">
                    {activeToss.mode === 'slot_pick' ? (
                      activeToss.winnerLabel?.includes('&') ? (
                        <span>
                          🎲 Selected:{' '}
                          <span className="text-white">{activeToss.winnerLabel}</span>{' '}
                          play on court!
                        </span>
                      ) : (
                        <span>
                          🪙 {activeToss.lastFlip.toUpperCase()}!{' '}
                          <span className="text-white">{activeToss.winnerLabel}</span>{' '}
                          {remainingOpenSlots === 0
                            ? 'plays on court!'
                            : 'locked in — toss for next slot!'}
                        </span>
                      )
                    ) : (
                      <span>
                        🪙 {activeToss.lastFlip.toUpperCase()}!{' '}
                        <span className="text-white">{activeToss.winnerLabel}</span> wins the toss (serves / picks side)!
                      </span>
                    )}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={handleCoinFlip}
                    disabled={!tossPair || isCoinFlipping}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 text-black font-black text-xs hover:brightness-110 active:scale-95 transition-all min-h-[42px] disabled:opacity-50"
                  >
                    {isCoinFlipping
                      ? 'Flipping...'
                      : tossPair?.mode === 'slot_pick'
                        ? `Flip: ${tossPair.heads.team.teamLabel} vs ${tossPair.tails.team.teamLabel}`
                        : activeToss?.lastFlip
                          ? 'Re-toss Coin 🪙'
                          : 'Toss Coin 🪙'}
                  </button>

                  {remainingOpenSlots > 0 && remainingTiedInfos.length >= 3 && (
                    <button
                      type="button"
                      onClick={handleQuickDrawBoth}
                      disabled={isCoinFlipping}
                      className="px-3.5 py-2.5 rounded-xl bg-[#1a1a26] hover:bg-[#242436] border border-amber-400/40 text-amber-200 font-bold text-xs active:scale-95 transition-all min-h-[42px] disabled:opacity-50"
                    >
                      Quick Toss {remainingOpenSlots === 2 ? 'Both Slots' : 'Remaining'} 🎲
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import type { Match, ShuffledTeamPair } from '../types';

export interface PlayerPlayHistory {
  matchesPlayed: number;
  wins: number;
  consecutiveRecent: number;
}

export interface TeamPriorityInfo {
  team: ShuffledTeamPair;
  p1History: PlayerPlayHistory;
  p2History: PlayerPlayHistory;
  minMatches: number;
  maxMatches: number;
  totalMatches: number;
  played2InRowSamePair: boolean;
  bothPlayed2InRow: boolean;
  anyPlayed2InRow: boolean;
  minConsecutive: number;
  maxConsecutive: number;
  status: 'locked' | 'tied' | 'waiting';
  reason: string;
}

export interface CourtPriorityEvaluation {
  allTeams: TeamPriorityInfo[];
  lockedTeams: TeamPriorityInfo[];
  tiedTeams: TeamPriorityInfo[];
  waitingTeams: TeamPriorityInfo[];
  openSlots: number;
  totalMatchesRecorded: number;
  allZeroMatches: boolean;
  needsTossForSlot: boolean;
  hasOnlyTwoTeams: boolean;
}

function makePairKey(id1: string, id2: string): string {
  return id1 < id2 ? `${id1}|${id2}` : `${id2}|${id1}`;
}

function getMatchParticipantIds(m: Match): string[] {
  return [
    m.teamA.slot1PlayerId,
    m.teamA.slot2PlayerId,
    m.teamB.slot1PlayerId,
    m.teamB.slot2PlayerId,
  ].filter(Boolean);
}

/**
 * Computes individual matches played, wins, and consecutive recent matches played in a row
 * from real match history (excluding manual custom-bet adjustments).
 * Also identifies exact pairs that played together in both of the last 2 consecutive matches.
 */
export function computePlayerPlayHistory(matches: Match[]): {
  byPlayer: Map<string, PlayerPlayHistory>;
  lastTwoSamePairs: Set<string>;
  realMatchCount: number;
} {
  const realMatches = matches
    .filter((m) => !m.isManualAdjustment)
    .sort((a, b) => a.timestamp - b.timestamp);

  const byPlayer = new Map<string, PlayerPlayHistory>();

  const ensure = (id: string): PlayerPlayHistory => {
    let entry = byPlayer.get(id);
    if (!entry) {
      entry = { matchesPlayed: 0, wins: 0, consecutiveRecent: 0 };
      byPlayer.set(id, entry);
    }
    return entry;
  };

  // Total matches played and wins
  for (const m of realMatches) {
    const participants = new Set(getMatchParticipantIds(m));
    const winners = new Set(
      m.winner === 'teamA'
        ? [m.teamA.slot1PlayerId, m.teamA.slot2PlayerId]
        : [m.teamB.slot1PlayerId, m.teamB.slot2PlayerId]
    );

    for (const pid of participants) {
      const h = ensure(pid);
      h.matchesPlayed += 1;
      if (winners.has(pid)) h.wins += 1;
    }
  }

  // Consecutive recent matches in a row (walk backwards from the latest match)
  const playerIdsSeen = Array.from(byPlayer.keys());
  for (const pid of playerIdsSeen) {
    let streak = 0;
    for (let i = realMatches.length - 1; i >= 0; i--) {
      const participants = getMatchParticipantIds(realMatches[i]);
      if (participants.includes(pid)) {
        streak += 1;
      } else {
        break;
      }
    }
    byPlayer.get(pid)!.consecutiveRecent = streak;
  }

  // Exact team pairs that played together in BOTH of the last 2 consecutive matches
  const lastTwoSamePairs = new Set<string>();
  if (realMatches.length >= 2) {
    const latest = realMatches[realMatches.length - 1];
    const prev = realMatches[realMatches.length - 2];

    const latestPairs = new Set<string>([
      makePairKey(latest.teamA.slot1PlayerId, latest.teamA.slot2PlayerId),
      makePairKey(latest.teamB.slot1PlayerId, latest.teamB.slot2PlayerId),
    ]);
    const prevPairs = new Set<string>([
      makePairKey(prev.teamA.slot1PlayerId, prev.teamA.slot2PlayerId),
      makePairKey(prev.teamB.slot1PlayerId, prev.teamB.slot2PlayerId),
    ]);

    for (const pk of latestPairs) {
      if (prevPairs.has(pk)) {
        lastTwoSamePairs.add(pk);
      }
    }
  }

  return {
    byPlayer,
    lastTwoSamePairs,
    realMatchCount: realMatches.length,
  };
}

export function getPlayerHistory(
  byPlayer: Map<string, PlayerPlayHistory>,
  playerId: string
): PlayerPlayHistory {
  return byPlayer.get(playerId) ?? { matchesPlayed: 0, wins: 0, consecutiveRecent: 0 };
}

/**
 * Primary priority rank key used to determine both ordering AND exact ties for Coin Toss.
 * Rules:
 * 1. Exact same pair that just played 2 matches in a row together rests behind others.
 * 2. Team where BOTH individuals just played 2+ matches in a row rests behind others.
 * 3. Individual minimum matches played (so if even 1 player on a team has fewer matches,
 *    that team gets priority to play first!).
 * 4. Individual maximum matches played (secondary fairness check).
 */
function comparePrimaryPriority(a: TeamPriorityInfo, b: TeamPriorityInfo): number {
  if (a.played2InRowSamePair !== b.played2InRowSamePair) {
    return a.played2InRowSamePair ? 1 : -1;
  }
  if (a.bothPlayed2InRow !== b.bothPlayed2InRow) {
    return a.bothPlayed2InRow ? 1 : -1;
  }
  if (a.minMatches !== b.minMatches) {
    return a.minMatches - b.minMatches;
  }
  if (a.maxMatches !== b.maxMatches) {
    return a.maxMatches - b.maxMatches;
  }
  return 0;
}

/**
 * Evaluates all shuffled teams (2, 3, 4, 5+ teams, even or odd player counts)
 * to decide which 2 teams should play first on court after a shuffle.
 */
export function evaluateTeamPriorities(
  teams: ShuffledTeamPair[],
  matches: Match[]
): CourtPriorityEvaluation {
  const { byPlayer, lastTwoSamePairs, realMatchCount } = computePlayerPlayHistory(matches);

  const enriched: TeamPriorityInfo[] = teams.map((team) => {
    const p1History = getPlayerHistory(byPlayer, team.player1.id);
    const p2History = getPlayerHistory(byPlayer, team.player2.id);
    const pairKey = makePairKey(team.player1.id, team.player2.id);

    const minMatches = Math.min(p1History.matchesPlayed, p2History.matchesPlayed);
    const maxMatches = Math.max(p1History.matchesPlayed, p2History.matchesPlayed);
    const totalMatches = p1History.matchesPlayed + p2History.matchesPlayed;
    const played2InRowSamePair = lastTwoSamePairs.has(pairKey);
    const bothPlayed2InRow =
      p1History.consecutiveRecent >= 2 && p2History.consecutiveRecent >= 2;
    const anyPlayed2InRow =
      p1History.consecutiveRecent >= 2 || p2History.consecutiveRecent >= 2;
    const minConsecutive = Math.min(
      p1History.consecutiveRecent,
      p2History.consecutiveRecent
    );
    const maxConsecutive = Math.max(
      p1History.consecutiveRecent,
      p2History.consecutiveRecent
    );

    return {
      team,
      p1History,
      p2History,
      minMatches,
      maxMatches,
      totalMatches,
      played2InRowSamePair,
      bothPlayed2InRow,
      anyPlayed2InRow,
      minConsecutive,
      maxConsecutive,
      status: 'waiting',
      reason: '',
    };
  });

  // Sort by primary priority, then by teamIndex for deterministic display
  const sorted = [...enriched].sort((a, b) => {
    const primary = comparePrimaryPriority(a, b);
    if (primary !== 0) return primary;
    return a.team.teamIndex - b.team.teamIndex;
  });

  const allZeroMatches =
    sorted.length > 0 && sorted.every((t) => t.maxMatches === 0);
  const hasOnlyTwoTeams = sorted.length === 2;

  if (sorted.length <= 2) {
    for (const info of sorted) {
      info.status = 'locked';
      if (allZeroMatches) {
        info.reason = 'First match (0 played)';
      } else if (info.played2InRowSamePair) {
        info.reason = 'Played 2 in a row (only 2 teams)';
      } else {
        info.reason = 'Ready on court';
      }
    }

    return {
      allTeams: sorted,
      lockedTeams: sorted,
      tiedTeams: [],
      waitingTeams: [],
      openSlots: 0,
      totalMatchesRecorded: realMatchCount,
      allZeroMatches,
      needsTossForSlot: false,
      hasOnlyTwoTeams,
    };
  }

  // Group teams into primary priority tiers
  const tiers: TeamPriorityInfo[][] = [];
  for (const info of sorted) {
    const lastTier = tiers[tiers.length - 1];
    if (lastTier && comparePrimaryPriority(lastTier[0], info) === 0) {
      lastTier.push(info);
    } else {
      tiers.push([info]);
    }
  }

  const lockedTeams: TeamPriorityInfo[] = [];
  let tiedTeams: TeamPriorityInfo[] = [];
  const waitingTeams: TeamPriorityInfo[] = [];
  const slotsNeeded = 2;

  for (const tier of tiers) {
    const remaining = slotsNeeded - lockedTeams.length;
    if (remaining <= 0) {
      waitingTeams.push(...tier);
    } else if (tier.length <= remaining) {
      lockedTeams.push(...tier);
    } else {
      tiedTeams = [...tier];
      // Any remaining tiers go straight to waiting
      const tierIdx = tiers.indexOf(tier);
      for (let j = tierIdx + 1; j < tiers.length; j++) {
        waitingTeams.push(...tiers[j]);
      }
      break;
    }
  }

  const openSlots = Math.max(0, slotsNeeded - lockedTeams.length);
  const minWaitingMatches = waitingTeams.length
    ? Math.min(...waitingTeams.map((w) => w.minMatches))
    : null;

  for (const info of lockedTeams) {
    info.status = 'locked';
    if (info.minMatches === 0 && !allZeroMatches) {
      info.reason = '0 matches played (Priority)';
    } else if (minWaitingMatches !== null && info.minMatches < minWaitingMatches) {
      info.reason = `Fewer matches (${info.minMatches}M)`;
    } else if (waitingTeams.some((w) => w.played2InRowSamePair)) {
      info.reason = 'Fresh — other pair played 2 in a row';
    } else if (waitingTeams.some((w) => w.bothPlayed2InRow)) {
      info.reason = 'Rested player priority';
    } else {
      info.reason = `Priority (${info.minMatches}M)`;
    }
  }

  for (const info of tiedTeams) {
    info.status = 'tied';
    if (allZeroMatches) {
      info.reason = '0 matches — Coin Toss';
    } else if (info.played2InRowSamePair) {
      info.reason = 'Tied (2-in-a-row) — Coin Toss';
    } else {
      info.reason = `Tied (${info.minMatches}/${info.maxMatches}M) — Coin Toss`;
    }
  }

  for (const info of waitingTeams) {
    info.status = 'waiting';
    if (info.played2InRowSamePair) {
      info.reason = 'Played last 2 matches together';
    } else if (info.bothPlayed2InRow) {
      info.reason = 'Both played 2+ in a row';
    } else {
      info.reason = `More matches (${info.minMatches}/${info.maxMatches}M)`;
    }
  }

  return {
    allTeams: sorted,
    lockedTeams,
    tiedTeams,
    waitingTeams,
    openSlots,
    totalMatchesRecorded: realMatchCount,
    allZeroMatches,
    needsTossForSlot: openSlots > 0 && tiedTeams.length > openSlots,
    hasOnlyTwoTeams: false,
  };
}

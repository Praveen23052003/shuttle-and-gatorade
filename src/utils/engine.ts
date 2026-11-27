import type { 
  AppState, 
  DebtRecord, 
  Match, 
  PairwiseDebt, 
  Player, 
  PlayerPaymentBreakdown, 
  PlayerStats, 
  Settlement, 
  SevenPlayerRotation,
  TournamentMatchState,
  TournamentSeries 
} from '../types';

export const INITIAL_PLAYER_NAMES = [
  'Praveen',
  'Manish',
  'Indarjeeth',
  'Rinku',
  'Guddu',
  'Vikas',
  'Chintu',
  'Manju',
];

export const STORAGE_KEY = 'shuttle_gatorade_v1';
export const GATORADE_PRICE_RS = 20;

/**
 * Court pricing rule:
 * Monday to Thursday (Weekdays): ₹300 total
 * Friday to Sunday (Weekends): ₹350 total
 */
export function getDefaultCourtFee(date: Date = new Date()): {
  dayName: string;
  isWeekend: boolean;
  defaultFee: number;
} {
  const day = date.getDay(); // 0 is Sun, 1 is Mon, ..., 5 is Fri, 6 is Sat
  const isWeekend = day === 0 || day === 5 || day === 6; // Friday to Sunday
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  return {
    dayName: dayNames[day],
    isWeekend,
    defaultFee: isWeekend ? 350 : 300,
  };
}

/**
 * Computes individual player financial breakdowns:
 * - Court money: (Total court fee / present players)
 * - Gatorade money: (Gatorades owed * ₹20)
 * - Total amount to pay: (Court money + Gatorade money)
 */
export function computePlayerPaymentBreakdowns(
  playerStats: PlayerStats[],
  sessionPlayerIds: string[],
  courtFee: number
): PlayerPaymentBreakdown[] {
  const presentCount = sessionPlayerIds.length > 0 ? sessionPlayerIds.length : 1;
  const courtPerPerson = Math.round((courtFee / presentCount) * 10) / 10;

  return playerStats.map((stat) => {
    const isPresent = sessionPlayerIds.includes(stat.playerId);
    const courtMoney = isPresent ? courtPerPerson : 0;
    const gatoradeMoneyToPay = stat.toGive * GATORADE_PRICE_RS;
    const gatoradeMoneyToReceive = stat.toReceive * GATORADE_PRICE_RS;
    const totalToPay = Math.round((courtMoney + gatoradeMoneyToPay) * 10) / 10;
    const netTotal = Math.round((courtMoney + (stat.toGive - stat.toReceive) * GATORADE_PRICE_RS) * 10) / 10;

    return {
      playerId: stat.playerId,
      name: stat.name,
      isPresent,
      courtMoney,
      gatoradeBottlesOwed: stat.toGive,
      gatoradeBottlesReceivable: stat.toReceive,
      gatoradeMoneyToPay,
      gatoradeMoneyToReceive,
      totalToPay,
      netTotal,
    };
  });
}

export function createInitialState(): AppState {
  const timestamp = Date.now();
  const players: Player[] = INITIAL_PLAYER_NAMES.map((name, index) => ({
    id: `p_${index + 1}_${name.toLowerCase()}`,
    name,
    createdAt: timestamp + index,
    archived: false,
  }));

  return {
    version: 1,
    players,
    matches: [],
    settlements: [],
    selectedSessionPlayerIds: players.map((p) => p.id),
    tournaments: [],
  };
}

/**
 * Calculates debts generated for a match, supporting individual stakes per slot & extra side bets
 */
export function calculateMatchDebts(
  teamA: { slot1PlayerId: string; slot2PlayerId: string },
  teamB: { slot1PlayerId: string; slot2PlayerId: string },
  winner: 'teamA' | 'teamB',
  stake: number,
  mode: 'strict_slots' | 'pool' = 'strict_slots',
  slot1Stake?: number,
  slot2Stake?: number,
  sideBets?: DebtRecord[]
): DebtRecord[] {
  const debts: DebtRecord[] = [];
  const s1 = typeof slot1Stake === 'number' && slot1Stake > 0 ? slot1Stake : stake;
  const s2 = typeof slot2Stake === 'number' && slot2Stake > 0 ? slot2Stake : stake;

  if (winner === 'teamA') {
    // Team B lost, owes Team A
    if (mode === 'strict_slots') {
      debts.push({
        debtorId: teamB.slot1PlayerId,
        creditorId: teamA.slot1PlayerId,
        amount: s1,
        reason: 'Slot 1 Matchup Bet',
      });
      debts.push({
        debtorId: teamB.slot2PlayerId,
        creditorId: teamA.slot2PlayerId,
        amount: s2,
        reason: 'Slot 2 Matchup Bet',
      });
    } else {
      // Pool mode: Losers owe stake each to winning team slots
      debts.push({
        debtorId: teamB.slot1PlayerId,
        creditorId: teamA.slot1PlayerId,
        amount: s1,
        reason: 'Pool Mode Bet (S1)',
      });
      debts.push({
        debtorId: teamB.slot2PlayerId,
        creditorId: teamA.slot2PlayerId,
        amount: s2,
        reason: 'Pool Mode Bet (S2)',
      });
    }
  } else {
    // Team B won, Team A lost, owes Team B
    if (mode === 'strict_slots') {
      debts.push({
        debtorId: teamA.slot1PlayerId,
        creditorId: teamB.slot1PlayerId,
        amount: s1,
        reason: 'Slot 1 Matchup Bet',
      });
      debts.push({
        debtorId: teamA.slot2PlayerId,
        creditorId: teamB.slot2PlayerId,
        amount: s2,
        reason: 'Slot 2 Matchup Bet',
      });
    } else {
      // Pool mode
      debts.push({
        debtorId: teamA.slot1PlayerId,
        creditorId: teamB.slot1PlayerId,
        amount: s1,
        reason: 'Pool Mode Bet (S1)',
      });
      debts.push({
        debtorId: teamA.slot2PlayerId,
        creditorId: teamB.slot2PlayerId,
        amount: s2,
        reason: 'Pool Mode Bet (S2)',
      });
    }
  }

  // Append any extra side bets if provided
  if (sideBets && sideBets.length > 0) {
    for (const sb of sideBets) {
      if (sb.amount > 0 && sb.debtorId !== sb.creditorId) {
        debts.push({
          debtorId: sb.debtorId,
          creditorId: sb.creditorId,
          amount: sb.amount,
          reason: sb.reason || 'Additional Custom Bet',
        });
      }
    }
  }

  return debts;
}

/**
 * 7-Player Rotation System Engine:
 * When 7 players are playing, forms:
 * - Team A (2 players)
 * - Team B (2 players)
 * - Team C (2 players)
 * - Odd Player (1 player waiting)
 * Match 1: Team A vs Team B.
 * Match 2: Team C vs Team D (Odd Player + 1 chosen player from the losing team).
 */
export function generateSevenPlayerRotation(playerIds: string[]): SevenPlayerRotation | null {
  if (playerIds.length < 7) return null;
  // Randomly shuffle the 7 players
  const shuffled = [...playerIds].sort(() => Math.random() - 0.5);
  return {
    activePlayerIds: shuffled.slice(0, 7),
    teamA: [shuffled[0], shuffled[1]],
    teamB: [shuffled[2], shuffled[3]],
    teamC: [shuffled[4], shuffled[5]],
    oddPlayerId: shuffled[6],
  };
}

export function formSevenPlayerTeamD(
  rotation: SevenPlayerRotation,
  winner: 'teamA' | 'teamB',
  chosenLoserId: string
): SevenPlayerRotation {
  return {
    ...rotation,
    match1Winner: winner,
    selectedLoserId: chosenLoserId,
    teamD: [chosenLoserId, rotation.oddPlayerId],
  };
}

/**
 * Creates a Tournament Series based on present players count (4, 6, 7, 8, etc.):
 * - 4 Players: 1 Match (Grand Final)
 * - 6 Players: 2 Matches (Semi-Final -> Grand Final)
 * - 7 Players: 3 Matches (Round 1 -> Semi-Final [Odd Rule] -> Grand Final)
 * - 8 Players: 3 Matches (Semi-Final 1 -> Semi-Final 2 -> Grand Final)
 */
export function createTournamentSeries(
  playerIds: string[],
  seriesNumber: number = 1
): TournamentSeries | null {
  if (playerIds.length < 4) return null;

  // Shuffle player IDs randomly
  const shuffled = [...playerIds];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const count = shuffled.length;
  const seriesId = `series_${Date.now()}`;

  // 4 Players: Single Grand Final
  if (count === 4) {
    const teamA: [string, string] = [shuffled[0], shuffled[1]];
    const teamB: [string, string] = [shuffled[2], shuffled[3]];
    return {
      id: seriesId,
      seriesNumber,
      totalPlayers: 4,
      createdAt: Date.now(),
      format: '4_players_final',
      teamsDistributed: { teamA, teamB },
      currentMatchIndex: 1,
      isCompleted: false,
      matches: [
        {
          matchIndex: 1,
          stageName: 'Grand Final 🏆',
          teamA: { slot1PlayerId: teamA[0], slot2PlayerId: teamA[1] },
          teamB: { slot1PlayerId: teamB[0], slot2PlayerId: teamB[1] },
          stake: 1,
          isCompleted: false,
        },
      ],
    };
  }

  // 6 Players: Match 1 Semi-Final -> Match 2 Grand Final
  if (count === 6) {
    const teamA: [string, string] = [shuffled[0], shuffled[1]];
    const teamB: [string, string] = [shuffled[2], shuffled[3]];
    const teamC: [string, string] = [shuffled[4], shuffled[5]];
    return {
      id: seriesId,
      seriesNumber,
      totalPlayers: 6,
      createdAt: Date.now(),
      format: '6_players_semi_final',
      teamsDistributed: { teamA, teamB, teamC },
      currentMatchIndex: 1,
      isCompleted: false,
      matches: [
        {
          matchIndex: 1,
          stageName: 'Match 1 (Semi-Final)',
          teamA: { slot1PlayerId: teamA[0], slot2PlayerId: teamA[1] },
          teamB: { slot1PlayerId: teamB[0], slot2PlayerId: teamB[1] },
          stake: 1,
          isCompleted: false,
        },
        {
          matchIndex: 2,
          stageName: 'Match 2 (Grand Final 🏆)',
          teamA: { slot1PlayerId: '', slot2PlayerId: '' }, // populated from Match 1 winner
          teamB: { slot1PlayerId: teamC[0], slot2PlayerId: teamC[1] },
          stake: 1,
          isCompleted: false,
        },
      ],
    };
  }

  // 7 Players: Round 1 -> Semi-Final (Odd Rule) -> Grand Final
  if (count === 7) {
    const teamA: [string, string] = [shuffled[0], shuffled[1]];
    const teamB: [string, string] = [shuffled[2], shuffled[3]];
    const teamC: [string, string] = [shuffled[4], shuffled[5]];
    const singlePlayerD = shuffled[6];
    return {
      id: seriesId,
      seriesNumber,
      totalPlayers: 7,
      createdAt: Date.now(),
      format: '7_players_odd_series',
      teamsDistributed: { teamA, teamB, teamC, singlePlayerD },
      currentMatchIndex: 1,
      isCompleted: false,
      matches: [
        {
          matchIndex: 1,
          stageName: 'Match 1 (Round 1: Team A vs Team B)',
          teamA: { slot1PlayerId: teamA[0], slot2PlayerId: teamA[1] },
          teamB: { slot1PlayerId: teamB[0], slot2PlayerId: teamB[1] },
          stake: 1,
          isCompleted: false,
        },
        {
          matchIndex: 2,
          stageName: 'Match 2 (Semi-Final: Team C vs Odd Player + Loser)',
          teamA: { slot1PlayerId: teamC[0], slot2PlayerId: teamC[1] },
          teamB: { slot1PlayerId: singlePlayerD, slot2PlayerId: '' }, // populated after Match 1
          stake: 1,
          isCompleted: false,
        },
        {
          matchIndex: 3,
          stageName: 'Match 3 (Grand Final 🏆: Winner 1 vs Winner 2)',
          teamA: { slot1PlayerId: '', slot2PlayerId: '' },
          teamB: { slot1PlayerId: '', slot2PlayerId: '' },
          stake: 1,
          isCompleted: false,
        },
      ],
    };
  }

  // 8 Players: Dual Semi-Finals -> Grand Final
  if (count >= 8) {
    const teamA: [string, string] = [shuffled[0], shuffled[1]];
    const teamB: [string, string] = [shuffled[2], shuffled[3]];
    const teamC: [string, string] = [shuffled[4], shuffled[5]];
    const teamD: [string, string] = [shuffled[6], shuffled[7]];
    return {
      id: seriesId,
      seriesNumber,
      totalPlayers: 8,
      createdAt: Date.now(),
      format: '8_players_bracket',
      teamsDistributed: { teamA, teamB, teamC, teamD },
      currentMatchIndex: 1,
      isCompleted: false,
      matches: [
        {
          matchIndex: 1,
          stageName: 'Match 1 (Semi-Final 1: Team A vs Team B)',
          teamA: { slot1PlayerId: teamA[0], slot2PlayerId: teamA[1] },
          teamB: { slot1PlayerId: teamB[0], slot2PlayerId: teamB[1] },
          stake: 1,
          isCompleted: false,
        },
        {
          matchIndex: 2,
          stageName: 'Match 2 (Semi-Final 2: Team C vs Team D)',
          teamA: { slot1PlayerId: teamC[0], slot2PlayerId: teamC[1] },
          teamB: { slot1PlayerId: teamD[0], slot2PlayerId: teamD[1] },
          stake: 1,
          isCompleted: false,
        },
        {
          matchIndex: 3,
          stageName: 'Match 3 (Grand Final 🏆: Winner 1 vs Winner 2)',
          teamA: { slot1PlayerId: '', slot2PlayerId: '' },
          teamB: { slot1PlayerId: '', slot2PlayerId: '' },
          stake: 1,
          isCompleted: false,
        },
      ],
    };
  }

  // 5 Players: Match 1 -> Match 2 Final
  const teamA: [string, string] = [shuffled[0], shuffled[1]];
  const teamB: [string, string] = [shuffled[2], shuffled[3]];
  const singlePlayerD = shuffled[4];
  return {
    id: seriesId,
    seriesNumber,
    totalPlayers: 5,
    createdAt: Date.now(),
    format: '5_players_series',
    teamsDistributed: { teamA, teamB, singlePlayerD },
    currentMatchIndex: 1,
    isCompleted: false,
    matches: [
      {
        matchIndex: 1,
        stageName: 'Match 1 (Semi-Final: Team A vs Team B)',
        teamA: { slot1PlayerId: teamA[0], slot2PlayerId: teamA[1] },
        teamB: { slot1PlayerId: teamB[0], slot2PlayerId: teamB[1] },
        stake: 1,
        isCompleted: false,
      },
      {
        matchIndex: 2,
        stageName: 'Match 2 (Grand Final 🏆: Winner vs Odd Player + Loser)',
        teamA: { slot1PlayerId: '', slot2PlayerId: '' },
        teamB: { slot1PlayerId: singlePlayerD, slot2PlayerId: '' },
        stake: 1,
        isCompleted: false,
      },
    ],
  };
}

/**
 * Advances a Tournament Series after a match is recorded
 */
export function advanceTournamentSeries(
  series: TournamentSeries,
  completedMatchWinner: 'teamA' | 'teamB',
  scoreA?: number,
  scoreB?: number,
  chosenLoserId?: string
): TournamentSeries {
  const updatedMatches = series.matches.map((m) => {
    if (m.matchIndex === series.currentMatchIndex) {
      return {
        ...m,
        winner: completedMatchWinner,
        scoreA,
        scoreB,
        isCompleted: true,
      };
    }
    return m;
  });

  const m1 = updatedMatches[0];
  const m2 = updatedMatches[1];
  const m3 = updatedMatches[2];

  // Helper to extract winning team players
  const getWinnerPlayers = (match: TournamentMatchState): [string, string] => {
    if (match.winner === 'teamA') {
      return [match.teamA.slot1PlayerId, match.teamA.slot2PlayerId];
    }
    return [match.teamB.slot1PlayerId, match.teamB.slot2PlayerId];
  };

  // Helper to extract losing team players
  const getLoserPlayers = (match: TournamentMatchState): [string, string] => {
    if (match.winner === 'teamA') {
      return [match.teamB.slot1PlayerId, match.teamB.slot2PlayerId];
    }
    return [match.teamA.slot1PlayerId, match.teamA.slot2PlayerId];
  };

  // 1. If 4 Players (Only 1 match)
  if (series.format === '4_players_final') {
    return {
      ...series,
      matches: updatedMatches,
      championTeam: getWinnerPlayers(m1),
      isCompleted: true,
      completedAt: Date.now(),
      currentMatchIndex: 1,
    };
  }

  // 2. If 6 Players (2 matches: Semi -> Final)
  if (series.format === '6_players_semi_final') {
    if (series.currentMatchIndex === 1) {
      const winner1 = getWinnerPlayers(m1);
      const nextMatch: TournamentMatchState = {
        ...m2,
        teamA: { slot1PlayerId: winner1[0], slot2PlayerId: winner1[1] },
      };
      return {
        ...series,
        currentMatchIndex: 2,
        matches: [updatedMatches[0], nextMatch],
      };
    } else {
      // Final completed
      return {
        ...series,
        matches: updatedMatches,
        championTeam: getWinnerPlayers(m2),
        isCompleted: true,
        completedAt: Date.now(),
      };
    }
  }

  // 3. If 7 Players (3 matches: Match 1 -> Match 2 Semi [Odd rule] -> Match 3 Final)
  if (series.format === '7_players_odd_series') {
    if (series.currentMatchIndex === 1) {
      const m1Losers = getLoserPlayers(m1);
      const selectedLoser = chosenLoserId && m1Losers.includes(chosenLoserId) ? chosenLoserId : m1Losers[0];
      const singleD = series.teamsDistributed.singlePlayerD || '';

      const nextMatch: TournamentMatchState = {
        ...m2,
        teamA: {
          slot1PlayerId: series.teamsDistributed.teamC?.[0] || '',
          slot2PlayerId: series.teamsDistributed.teamC?.[1] || '',
        },
        teamB: {
          slot1PlayerId: singleD,
          slot2PlayerId: selectedLoser,
        },
      };

      return {
        ...series,
        chosenLoserIdForMatch2: selectedLoser,
        currentMatchIndex: 2,
        matches: [updatedMatches[0], nextMatch, updatedMatches[2]],
      };
    } else if (series.currentMatchIndex === 2) {
      // Match 2 completed, advance to Match 3 Final
      const winner1 = getWinnerPlayers(m1);
      const winner2 = getWinnerPlayers(m2);

      const finalMatch: TournamentMatchState = {
        ...m3,
        teamA: { slot1PlayerId: winner1[0], slot2PlayerId: winner1[1] },
        teamB: { slot1PlayerId: winner2[0], slot2PlayerId: winner2[1] },
      };

      return {
        ...series,
        currentMatchIndex: 3,
        matches: [updatedMatches[0], updatedMatches[1], finalMatch],
      };
    } else {
      // Grand Final completed
      return {
        ...series,
        matches: updatedMatches,
        championTeam: getWinnerPlayers(m3),
        isCompleted: true,
        completedAt: Date.now(),
      };
    }
  }

  // 4. If 8 Players (3 matches: Semi 1 -> Semi 2 -> Grand Final)
  if (series.format === '8_players_bracket') {
    if (series.currentMatchIndex === 1) {
      // Semi 1 completed, advance to Semi 2 (Team C vs Team D)
      return {
        ...series,
        currentMatchIndex: 2,
        matches: updatedMatches,
      };
    } else if (series.currentMatchIndex === 2) {
      // Semi 2 completed, advance to Grand Final (Winner Semi 1 vs Winner Semi 2)
      const winner1 = getWinnerPlayers(m1);
      const winner2 = getWinnerPlayers(m2);

      const finalMatch: TournamentMatchState = {
        ...m3,
        teamA: { slot1PlayerId: winner1[0], slot2PlayerId: winner1[1] },
        teamB: { slot1PlayerId: winner2[0], slot2PlayerId: winner2[1] },
      };

      return {
        ...series,
        currentMatchIndex: 3,
        matches: [updatedMatches[0], updatedMatches[1], finalMatch],
      };
    } else {
      // Grand Final completed
      return {
        ...series,
        matches: updatedMatches,
        championTeam: getWinnerPlayers(m3),
        isCompleted: true,
        completedAt: Date.now(),
      };
    }
  }

  // 5. If 5 Players (2 matches)
  if (series.currentMatchIndex === 1) {
    const winner1 = getWinnerPlayers(m1);
    const m1Losers = getLoserPlayers(m1);
    const selectedLoser = chosenLoserId && m1Losers.includes(chosenLoserId) ? chosenLoserId : m1Losers[0];
    const singleD = series.teamsDistributed.singlePlayerD || '';

    const finalMatch: TournamentMatchState = {
      ...m2,
      teamA: { slot1PlayerId: winner1[0], slot2PlayerId: winner1[1] },
      teamB: { slot1PlayerId: singleD, slot2PlayerId: selectedLoser },
    };

    return {
      ...series,
      currentMatchIndex: 2,
      matches: [updatedMatches[0], finalMatch],
    };
  } else {
    return {
      ...series,
      matches: updatedMatches,
      championTeam: getWinnerPlayers(m2),
      isCompleted: true,
      completedAt: Date.now(),
    };
  }
}

/**
 * Computes all net pairwise debts between players across all matches and settlements.
 * Reciprocal debts between any two players are automatically netted out.
 */
export function computeNetPairwiseDebts(
  players: Player[],
  matches: Match[],
  settlements: Settlement[]
): PairwiseDebt[] {
  const playerMap = new Map<string, string>();
  players.forEach((p) => playerMap.set(p.id, p.name));

  // Key format: `${debtorId}->${creditorId}`
  const grossLedger = new Map<string, number>();

  // 1. Add debts from matches
  for (const match of matches) {
    for (const debt of match.debtsGenerated) {
      if (debt.amount <= 0 || debt.debtorId === debt.creditorId) continue;
      const key = `${debt.debtorId}->${debt.creditorId}`;
      grossLedger.set(key, (grossLedger.get(key) || 0) + debt.amount);
    }
  }

  // 2. Subtract settlements
  for (const settlement of settlements) {
    if (settlement.amount <= 0 || settlement.debtorId === settlement.creditorId) continue;
    const key = `${settlement.debtorId}->${settlement.creditorId}`;
    grossLedger.set(key, (grossLedger.get(key) || 0) - settlement.amount);
  }

  // 3. Pairwise Netting
  // Identify all unique player pairs
  const playerIds = Array.from(new Set([
    ...players.map((p) => p.id),
    ...matches.flatMap((m) => [
      m.teamA.slot1PlayerId,
      m.teamA.slot2PlayerId,
      m.teamB.slot1PlayerId,
      m.teamB.slot2PlayerId,
    ]),
  ]));

  const netDebts: PairwiseDebt[] = [];
  const processedPairs = new Set<string>();

  for (let i = 0; i < playerIds.length; i++) {
    for (let j = i + 1; j < playerIds.length; j++) {
      const p1 = playerIds[i];
      const p2 = playerIds[j];
      const pairKey = [p1, p2].sort().join(':');

      if (processedPairs.has(pairKey)) continue;
      processedPairs.add(pairKey);

      const p1OwesP2 = grossLedger.get(`${p1}->${p2}`) || 0;
      const p2OwesP1 = grossLedger.get(`${p2}->${p1}`) || 0;

      const net = p1OwesP2 - p2OwesP1;

      if (net > 0) {
        netDebts.push({
          debtorId: p1,
          creditorId: p2,
          debtorName: playerMap.get(p1) || p1,
          creditorName: playerMap.get(p2) || p2,
          amount: net,
        });
      } else if (net < 0) {
        netDebts.push({
          debtorId: p2,
          creditorId: p1,
          debtorName: playerMap.get(p2) || p2,
          creditorName: playerMap.get(p1) || p1,
          amount: Math.abs(net),
        });
      }
    }
  }

  // Sort by highest debt first
  return netDebts.sort((a, b) => b.amount - a.amount || a.debtorName.localeCompare(b.debtorName));
}

/**
 * Computes individual player statistics: To Give, To Receive, Net, Matches, Wins, Win %
 */
export function computePlayerStats(
  players: Player[],
  matches: Match[],
  settlements: Settlement[]
): PlayerStats[] {
  const netDebts = computeNetPairwiseDebts(players, matches, settlements);

  // Initialize stats for each player
  const statsMap = new Map<string, PlayerStats>();

  for (const player of players) {
    statsMap.set(player.id, {
      playerId: player.id,
      name: player.name,
      matchesPlayed: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      toGive: 0,
      toReceive: 0,
      netBalance: 0,
    });
  }

  // Calculate matches and win counts
  for (const match of matches) {
    const teamAPlayers = [match.teamA.slot1PlayerId, match.teamA.slot2PlayerId];
    const teamBPlayers = [match.teamB.slot1PlayerId, match.teamB.slot2PlayerId];

    for (const pid of teamAPlayers) {
      const stat = statsMap.get(pid);
      if (stat) {
        stat.matchesPlayed += 1;
        if (match.winner === 'teamA') stat.wins += 1;
        else stat.losses += 1;
      }
    }

    for (const pid of teamBPlayers) {
      const stat = statsMap.get(pid);
      if (stat) {
        stat.matchesPlayed += 1;
        if (match.winner === 'teamB') stat.wins += 1;
        else stat.losses += 1;
      }
    }
  }

  // Calculate To Give and To Receive from net debts
  for (const debt of netDebts) {
    const debtorStat = statsMap.get(debt.debtorId);
    if (debtorStat) {
      debtorStat.toGive += debt.amount;
    }
    const creditorStat = statsMap.get(debt.creditorId);
    if (creditorStat) {
      creditorStat.toReceive += debt.amount;
    }
  }

  // Compute Net Balance and Win Rate
  for (const stat of statsMap.values()) {
    stat.netBalance = stat.toReceive - stat.toGive;
    stat.winRate = stat.matchesPlayed > 0
      ? Math.round((stat.wins / stat.matchesPlayed) * 100)
      : 0;
  }

  // Sort by net balance desc, then win rate desc
  return Array.from(statsMap.values()).sort((a, b) => {
    if (b.netBalance !== a.netBalance) return b.netBalance - a.netBalance;
    if (b.winRate !== a.winRate) return b.winRate - a.winRate;
    return b.wins - a.wins;
  });
}

/**
 * Generate human-readable Notepad format (.txt) with embedded JSON restore block
 */
export function generateNotepadBackup(state: AppState): string {
  const { players, matches, settlements } = state;
  const netDebts = computeNetPairwiseDebts(players, matches, settlements);
  const playerStats = computePlayerStats(players, matches, settlements);
  const dateStr = new Date().toLocaleString();

  let text = `======================================================================\n`;
  text += `             SHUTTLE & GATORADE — MATCH & BET BACKUP                  \n`;
  text += `======================================================================\n`;
  text += `Generated: ${dateStr}\n`;
  text += `Total Players: ${players.length} | Matches Played: ${matches.length} | Settlements: ${settlements.length}\n`;
  text += `----------------------------------------------------------------------\n\n`;

  text += `[1] ACTIVE GATORADE DEBTS (NET SIMPLIFIED)\n`;
  text += `----------------------------------------------------------------------\n`;
  if (netDebts.length === 0) {
    text += `  All balances settled! No pending Gatorades owed. Cheers! 🏸✨\n`;
  } else {
    netDebts.forEach((debt, idx) => {
      text += `  ${idx + 1}. ${debt.debtorName} owes ${debt.creditorName}: ${debt.amount} Gatorade${debt.amount > 1 ? 's' : ''}\n`;
    });
  }
  text += `\n`;

  text += `[2] PLAYER STANDINGS & LEADERBOARD\n`;
  text += `----------------------------------------------------------------------\n`;
  text += `  Rank  Player         Net Balance  To Give  To Recv  Matches  Wins  Win%\n`;
  text += `  ----  -------------  -----------  -------  -------  -------  ----  ----\n`;
  playerStats.forEach((p, idx) => {
    const rank = String(idx + 1).padEnd(4);
    const name = p.name.padEnd(13);
    const net = (p.netBalance > 0 ? `+${p.netBalance}` : `${p.netBalance}`).padEnd(11);
    const give = String(p.toGive).padEnd(7);
    const recv = String(p.toReceive).padEnd(7);
    const matchesCount = String(p.matchesPlayed).padEnd(7);
    const wins = String(p.wins).padEnd(4);
    const winRate = `${p.winRate}%`;
    text += `  ${rank}  ${name}  ${net}  ${give}  ${recv}  ${matchesCount}  ${wins}  ${winRate}\n`;
  });
  text += `\n`;

  const courtInfo = getDefaultCourtFee();
  const effectiveCourtFee = state.customCourtFee !== undefined ? state.customCourtFee : courtInfo.defaultFee;
  const sessionPlayerIds = state.selectedSessionPlayerIds || players.filter((p) => !p.archived).map((p) => p.id);
  const paymentBreakdowns = computePlayerPaymentBreakdowns(playerStats, sessionPlayerIds, effectiveCourtFee);
  const presentCount = sessionPlayerIds.length || 1;
  const courtShare = Math.round((effectiveCourtFee / presentCount) * 10) / 10;

  text += `[3] SESSION BILLING & PAYMENT BREAKDOWN\n`;
  text += `----------------------------------------------------------------------\n`;
  text += `  Day: ${courtInfo.dayName} (${courtInfo.isWeekend ? 'Weekend: ₹350' : 'Weekday: ₹300'})\n`;
  text += `  Court Fee: ₹${effectiveCourtFee} / ${presentCount} players = ₹${courtShare} each\n`;
  text += `  Gatorade Price: ₹${GATORADE_PRICE_RS} / bottle\n\n`;
  text += `  Player         Court Money  Gatorade Money  Total To Pay\n`;
  text += `  -------------  -----------  --------------  ------------\n`;
  paymentBreakdowns.forEach((pb) => {
    const name = pb.name.padEnd(13);
    const court = `₹${pb.courtMoney}`.padEnd(11);
    const gator = `₹${pb.gatoradeMoneyToPay}`.padEnd(14);
    const total = `₹${pb.totalToPay}`;
    text += `  ${name}  ${court}  ${gator}  ${total}\n`;
  });
  text += `\n`;

  text += `[4] RECENT MATCHES LOG (LATEST FIRST)\n`;
  text += `----------------------------------------------------------------------\n`;
  if (matches.length === 0) {
    text += `  No matches logged yet.\n`;
  } else {
    const playerMap = new Map(players.map((p) => [p.id, p.name]));
    const reversed = [...matches].reverse();
    reversed.forEach((m, idx) => {
      const mDate = new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const a1 = playerMap.get(m.teamA.slot1PlayerId) || 'P1';
      const a2 = playerMap.get(m.teamA.slot2PlayerId) || 'P2';
      const b1 = playerMap.get(m.teamB.slot1PlayerId) || 'P3';
      const b2 = playerMap.get(m.teamB.slot2PlayerId) || 'P4';
      const score = m.scoreA !== undefined && m.scoreB !== undefined ? ` [${m.scoreA} - ${m.scoreB}]` : '';
      const winnerStr = m.winner === 'teamA' ? `Team A (${a1} & ${a2}) Won` : `Team B (${b1} & ${b2}) Won`;
      text += `  #${matches.length - idx} [${mDate}] ${a1} & ${a2} VS ${b1} & ${b2}${score}\n`;
      text += `     Result: ${winnerStr} | Stake: ${m.stake} Gatorade(s) | Mode: ${m.mode}\n`;
      if (m.notes) text += `     Notes: ${m.notes}\n`;
    });
  }
  text += `\n`;

  if (settlements.length > 0) {
    text += `[4] SETTLEMENTS LOG\n`;
    text += `----------------------------------------------------------------------\n`;
    const playerMap = new Map(players.map((p) => [p.id, p.name]));
    settlements.forEach((s, idx) => {
      const sDate = new Date(s.timestamp).toLocaleDateString() + ' ' + new Date(s.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const debtor = playerMap.get(s.debtorId) || s.debtorId;
      const creditor = playerMap.get(s.creditorId) || s.creditorId;
      text += `  ${idx + 1}. [${sDate}] ${debtor} paid ${s.amount} Gatorade(s) to ${creditor}\n`;
    });
    text += `\n`;
  }

  text += `\n`;
  text += `----------------------------------------------------------------------\n`;
  text += `### SHUTTLE_AND_GATORADE_BACKUP_DATA_DO_NOT_MODIFY_BELOW ###\n`;
  text += JSON.stringify(state, null, 2);
  text += `\n### END_OF_BACKUP_DATA ###\n`;

  return text;
}

/**
 * Format message for WhatsApp sharing
 */
export function formatWhatsAppSummary(state: AppState): string {
  const { players, matches, settlements, selectedSessionPlayerIds, customCourtFee } = state;
  const netDebts = computeNetPairwiseDebts(players, matches, settlements);
  const playerStats = computePlayerStats(players, matches, settlements);
  const sessionPlayerIds = selectedSessionPlayerIds || players.filter((p) => !p.archived).map((p) => p.id);
  
  const courtInfo = getDefaultCourtFee();
  const effectiveCourtFee = customCourtFee !== undefined ? customCourtFee : courtInfo.defaultFee;
  const paymentBreakdowns = computePlayerPaymentBreakdowns(playerStats, sessionPlayerIds, effectiveCourtFee);
  const presentCount = sessionPlayerIds.length || 1;
  const courtShare = Math.round((effectiveCourtFee / presentCount) * 10) / 10;

  const dateStr = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  let msg = `🏸 *SHUTTLE & GATORADE LEDGER* 🏸\n`;
  msg += `📅 *Date:* ${dateStr} (${courtInfo.dayName})\n`;
  msg += `🎮 *Matches:* ${matches.length} | 👥 *Present Players:* ${sessionPlayerIds.length}\n`;
  msg += `🏟️ *Court Fee:* ₹${effectiveCourtFee} (${courtInfo.isWeekend ? 'Weekend: Fri-Sun' : 'Weekday: Mon-Thu'}) / ${presentCount} = *₹${courtShare} each*\n`;
  msg += `🍾 *Gatorade Rate:* ₹${GATORADE_PRICE_RS} / bottle\n\n`;

  msg += `⚡ *PENDING GATORADE DEBTS:*\n`;
  if (netDebts.length === 0) {
    msg += `✨ All balances are settled! Nobody owes any Gatorade! 🎉\n\n`;
  } else {
    netDebts.forEach((debt) => {
      const bottleEmoji = '🍾'.repeat(Math.min(debt.amount, 5));
      const amountInRs = debt.amount * GATORADE_PRICE_RS;
      msg += `• *${debt.debtorName}* owes *${debt.creditorName}*: ${debt.amount} Gatorade${debt.amount > 1 ? 's' : ''} (₹${amountInRs}) ${bottleEmoji}\n`;
    });
    msg += `\n`;
  }

  msg += `💰 *SESSION BILLING BREAKDOWN (Court + Gatorade):*\n`;
  paymentBreakdowns.forEach((pb) => {
    const presentTag = pb.isPresent ? '' : ' _(Away)_';
    msg += `• *${pb.name}*${presentTag}: Court ₹${pb.courtMoney} + Gatorade ₹${pb.gatoradeMoneyToPay} = *Total: ₹${pb.totalToPay}*`;
    if (pb.gatoradeMoneyToReceive > 0) {
      msg += ` _(Gets back ₹${pb.gatoradeMoneyToReceive} from won bets)_`;
    }
    msg += `\n`;
  });
  msg += `\n`;

  msg += `🏆 *PLAYER STANDINGS:*\n`;
  playerStats.forEach((p, idx) => {
    const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '▫️';
    const netSign = p.netBalance > 0 ? `+${p.netBalance}` : `${p.netBalance}`;
    msg += `${medal} *${p.name}*: Net ${netSign} 🍾 | ${p.wins}W - ${p.losses}L (${p.winRate}%)\n`;
  });

  msg += `\n_Generated by Shuttle & Gatorade Tracker_`;
  return msg;
}

/**
 * Validate imported AppState schema
 */
export function validateStateSchema(data: unknown): data is AppState {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<AppState>;

  if (!Array.isArray(candidate.players)) return false;
  if (!Array.isArray(candidate.matches)) return false;
  if (!Array.isArray(candidate.settlements)) return false;

  for (const p of candidate.players) {
    if (!p.id || typeof p.name !== 'string') return false;
  }

  return true;
}

/**
 * Parse uploaded backup file (.txt or .json)
 */
export function parseBackupFileContent(rawText: string): AppState {
  // First attempt: direct JSON
  try {
    const directParsed = JSON.parse(rawText.trim());
    if (validateStateSchema(directParsed)) {
      return directParsed;
    }
  } catch {
    // Not raw JSON, try extract embedded JSON block
  }

  // Look for embedded block
  const startMarker = '### SHUTTLE_AND_GATORADE_BACKUP_DATA_DO_NOT_MODIFY_BELOW ###';
  const endMarker = '### END_OF_BACKUP_DATA ###';

  const startIndex = rawText.indexOf(startMarker);
  const endIndex = rawText.indexOf(endMarker);

  if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
    const jsonStr = rawText.substring(startIndex + startMarker.length, endIndex).trim();
    try {
      const parsed = JSON.parse(jsonStr);
      if (validateStateSchema(parsed)) {
        return parsed;
      }
    } catch (e) {
      throw new Error('Found backup data block, but JSON parsing failed: ' + (e as Error).message);
    }
  }

  throw new Error('Invalid backup file format. Expected valid JSON or Shuttle & Gatorade Notepad .txt file.');
}

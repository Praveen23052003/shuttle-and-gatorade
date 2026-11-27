export interface Player {
  id: string;
  name: string;
  createdAt: number;
  archived?: boolean;
}

export type BetMode = 'strict_slots' | 'pool';

export interface DebtRecord {
  debtorId: string;   // Player who owes
  creditorId: string; // Player who receives
  amount: number;     // Number of Gatorades
  reason?: string;    // Optional reason (e.g., 'Slot 1 Bet', 'Slot 2 Raised Bet', 'Side Bet')
}

export interface Match {
  id: string;
  timestamp: number;
  tournamentId?: string;
  tournamentSeriesNumber?: number;
  tournamentStageName?: string;
  teamA: {
    slot1PlayerId: string;
    slot2PlayerId: string;
  };
  teamB: {
    slot1PlayerId: string;
    slot2PlayerId: string;
  };
  winner: 'teamA' | 'teamB';
  stake: number; // General/Base Gatorades per slot
  slot1Stake?: number; // Specific stake for Slot 1 matchup
  slot2Stake?: number; // Specific stake for Slot 2 matchup
  mode: BetMode;
  scoreA?: number;
  scoreB?: number;
  notes?: string;
  debtsGenerated: DebtRecord[];
  isManualAdjustment?: boolean;
}

export interface Settlement {
  id: string;
  timestamp: number;
  debtorId: string;   // Who paid
  creditorId: string; // Who received
  amount: number;     // Gatorades settled
  note?: string;
}

export interface PairwiseDebt {
  debtorId: string;
  creditorId: string;
  debtorName: string;
  creditorName: string;
  amount: number; // Net amount owed
}

export interface PlayerStats {
  playerId: string;
  name: string;
  matchesPlayed: number;
  wins: number;
  losses: number;
  winRate: number; // Percentage 0-100
  toGive: number;     // Total net Gatorades this player owes
  toReceive: number;  // Total net Gatorades owed to this player
  netBalance: number; // toReceive - toGive (positive = up Gatorades, negative = in debt)
}

export interface ShuffledTeamsDistribution {
  teamA: [string, string];
  teamB: [string, string];
  teamC?: [string, string];
  teamD?: [string, string]; // if 8 players (2 players)
  singlePlayerD?: string;   // if 5 or 7 players (the odd/bench player)
  totalPresent: number;
}

export interface SevenPlayerRotation {
  activePlayerIds: string[];
  teamA: [string, string];
  teamB: [string, string];
  teamC: [string, string];
  oddPlayerId: string; // The 7th player waiting
  match1Winner?: 'teamA' | 'teamB';
  selectedLoserId?: string; // Player from losing team selected to pair with oddPlayerId
  teamD?: [string, string]; // [selectedLoserId, oddPlayerId]
}

export interface PlayerPaymentBreakdown {
  playerId: string;
  name: string;
  isPresent: boolean;
  courtMoney: number;
  gatoradeBottlesOwed: number;
  gatoradeBottlesReceivable: number;
  gatoradeMoneyToPay: number;
  gatoradeMoneyToReceive: number;
  totalToPay: number; // courtMoney + gatoradeMoneyToPay
  netTotal: number;   // courtMoney + (toGive - toReceive) * 20
}

export interface TournamentMatchState {
  matchIndex: number; // 1, 2, or 3
  stageName: string;  // e.g. 'Round 1', 'Semi-Final', 'Grand Final'
  teamA: { slot1PlayerId: string; slot2PlayerId: string };
  teamB: { slot1PlayerId: string; slot2PlayerId: string };
  winner?: 'teamA' | 'teamB';
  scoreA?: number;
  scoreB?: number;
  stake: number;
  slot1Stake?: number;
  slot2Stake?: number;
  isCompleted: boolean;
  recordedMatchId?: string;
}

export interface TournamentSeries {
  id: string;
  seriesNumber: number;
  totalPlayers: number;
  format: '4_players_final' | '6_players_semi_final' | '7_players_odd_series' | '8_players_bracket' | '5_players_series';
  teamsDistributed: {
    teamA: [string, string];
    teamB: [string, string];
    teamC?: [string, string];
    teamD?: [string, string];
    singlePlayerD?: string;
  };
  currentMatchIndex: number; // 1, 2, or 3
  matches: TournamentMatchState[];
  chosenLoserIdForMatch2?: string;
  championTeam?: [string, string];
  isCompleted: boolean;
  createdAt?: number;
  completedAt?: number;
}

export interface AppState {
  version: number;
  players: Player[];
  matches: Match[];
  settlements: Settlement[];
  selectedSessionPlayerIds?: string[];
  customCourtFee?: number; // Optional user override for court fee
  activeTournamentSeries?: TournamentSeries;
  tournaments?: TournamentSeries[]; // Completed and saved tournament series history
}

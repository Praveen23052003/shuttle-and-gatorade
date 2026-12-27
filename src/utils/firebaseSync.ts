import type {
  AppState,
  Match,
  MatchDraftState,
  ShufflerState,
} from '../types';
import { createInitialState, validateStateSchema } from './engine';

export const DEFAULT_ROOM_ID = 'court-1';
export const ROOM_ID_STORAGE_KEY = 'shuttle_gatorade_room_id';
export const DRAFT_STORAGE_KEY = 'shuttle_gatorade_draft_v1';
export const SHUFFLER_STORAGE_KEY = 'shuttle_gatorade_shuffler_v1';

export interface SharedLiveState {
  appState: AppState;
  matchDraft: MatchDraftState;
  shufflerState: ShufflerState;
  updatedAt: number;
  clientId: string;
}

export const INITIAL_MATCH_DRAFT: MatchDraftState = {
  useIndividualStakes: false,
  baseStake: 1,
  slot1Stake: 1,
  slot2Stake: 1,
  mode: 'strict_slots',
  winner: null,
  scoreA: '',
  scoreB: '',
  notes: '',
  sideBets: [],
};

export const INITIAL_SHUFFLER_STATE: ShufflerState = {
  shuffledMatches: [],
  restingPlayer: null,
  soloTeam: null,
  shuffleCount: 0,
  lastPairKeys: [],
  lastMatchupKeys: [],
  recentBenchIds: [],
};

export function sanitizeRoomId(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');
  return cleaned || DEFAULT_ROOM_ID;
}

export function loadRoomId(): string {
  try {
    const saved = localStorage.getItem(ROOM_ID_STORAGE_KEY);
    return saved ? sanitizeRoomId(saved) : DEFAULT_ROOM_ID;
  } catch {
    return DEFAULT_ROOM_ID;
  }
}

export function saveRoomId(roomId: string): void {
  try {
    localStorage.setItem(ROOM_ID_STORAGE_KEY, sanitizeRoomId(roomId));
  } catch {
    // ignore storage errors
  }
}

export function loadLocalMatchDraft(): MatchDraftState {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return { ...INITIAL_MATCH_DRAFT };
    const parsed = JSON.parse(raw) as Partial<MatchDraftState>;
    return {
      ...INITIAL_MATCH_DRAFT,
      ...parsed,
      sideBets: Array.isArray(parsed.sideBets) ? parsed.sideBets : [],
    };
  } catch {
    return { ...INITIAL_MATCH_DRAFT };
  }
}

export function saveLocalMatchDraft(draft: MatchDraftState): void {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // ignore
  }
}

export function loadLocalShufflerState(): ShufflerState {
  try {
    const raw = localStorage.getItem(SHUFFLER_STORAGE_KEY);
    if (!raw) return { ...INITIAL_SHUFFLER_STATE };
    const parsed = JSON.parse(raw) as Partial<ShufflerState>;
    return {
      ...INITIAL_SHUFFLER_STATE,
      ...parsed,
      shuffledMatches: Array.isArray(parsed.shuffledMatches)
        ? parsed.shuffledMatches
        : [],
      lastPairKeys: Array.isArray(parsed.lastPairKeys)
        ? parsed.lastPairKeys
        : [],
      lastMatchupKeys: Array.isArray(parsed.lastMatchupKeys)
        ? parsed.lastMatchupKeys
        : [],
      recentBenchIds: Array.isArray(parsed.recentBenchIds)
        ? parsed.recentBenchIds
        : [],
      restingPlayer: parsed.restingPlayer ?? null,
      soloTeam: parsed.soloTeam ?? null,
    };
  } catch {
    return { ...INITIAL_SHUFFLER_STATE };
  }
}

export function saveLocalShufflerState(shuffler: ShufflerState): void {
  try {
    localStorage.setItem(SHUFFLER_STORAGE_KEY, JSON.stringify(shuffler));
  } catch {
    // ignore
  }
}

/**
 * Recursively strips undefined values from objects and arrays so Firebase Realtime Database
 * `set()` never throws on `undefined`. Note: Firebase RTDB drops empty arrays on read, which
 * `hydrateLivePayload` restores back to `[]`.
 */
export function sanitizeForFirebase<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirebase(item)) as unknown as T;
  }

  const out: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
    if (val !== undefined) {
      out[key] = sanitizeForFirebase(val);
    }
  }
  return out as T;
}

/**
 * Restores arrays and default fields stripped by Firebase Realtime Database.
 */
export function hydrateLivePayload(raw: unknown): SharedLiveState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const rawAppState = (obj.appState ?? {}) as Partial<AppState>;
  const fallback = createInitialState();

  const players = Array.isArray(rawAppState.players)
    ? rawAppState.players
    : fallback.players;

  const matches: Match[] = Array.isArray(rawAppState.matches)
    ? rawAppState.matches.map((m) => ({
        ...m,
        debtsGenerated: Array.isArray(m.debtsGenerated) ? m.debtsGenerated : [],
      }))
    : [];

  const settlements = Array.isArray(rawAppState.settlements)
    ? rawAppState.settlements
    : [];

  const activePlayerIds = players
    .filter((p) => !p.archived)
    .map((p) => p.id);

  const selectedSessionPlayerIds = Array.isArray(
    rawAppState.selectedSessionPlayerIds
  )
    ? rawAppState.selectedSessionPlayerIds
    : rawAppState.selectedSessionPlayerIds === undefined && matches.length === 0
      ? activePlayerIds
      : [];

  const hydratedAppState: AppState = {
    version: typeof rawAppState.version === 'number' ? rawAppState.version : 1,
    players,
    matches,
    settlements,
    selectedSessionPlayerIds,
    customCourtFee: rawAppState.customCourtFee,
    activeTournamentSeries: rawAppState.activeTournamentSeries,
    courtSlots: rawAppState.courtSlots ?? { a1: '', a2: '', b1: '', b2: '' },
  };

  if (!validateStateSchema(hydratedAppState)) {
    return null;
  }

  const rawDraft = (obj.matchDraft ?? {}) as Partial<MatchDraftState>;
  const hydratedDraft: MatchDraftState = {
    ...INITIAL_MATCH_DRAFT,
    ...rawDraft,
    winner: rawDraft.winner ?? null,
    sideBets: Array.isArray(rawDraft.sideBets) ? rawDraft.sideBets : [],
  };

  const rawShuffler = (obj.shufflerState ?? {}) as Partial<ShufflerState>;
  const rawToss = rawShuffler.courtToss;
  const hydratedShuffler: ShufflerState = {
    ...INITIAL_SHUFFLER_STATE,
    ...rawShuffler,
    shuffledMatches: Array.isArray(rawShuffler.shuffledMatches)
      ? rawShuffler.shuffledMatches
      : [],
    lastPairKeys: Array.isArray(rawShuffler.lastPairKeys)
      ? rawShuffler.lastPairKeys
      : [],
    lastMatchupKeys: Array.isArray(rawShuffler.lastMatchupKeys)
      ? rawShuffler.lastMatchupKeys
      : [],
    recentBenchIds: Array.isArray(rawShuffler.recentBenchIds)
      ? rawShuffler.recentBenchIds
      : [],
    restingPlayer: rawShuffler.restingPlayer ?? null,
    soloTeam: rawShuffler.soloTeam ?? null,
    courtToss:
      rawToss && typeof rawToss === 'object'
        ? {
            ...rawToss,
            shuffleCount:
              typeof rawToss.shuffleCount === 'number' ? rawToss.shuffleCount : 0,
            selectedTeamLabels: Array.isArray(rawToss.selectedTeamLabels)
              ? rawToss.selectedTeamLabels
              : [],
          }
        : undefined,
  };

  return {
    appState: hydratedAppState,
    matchDraft: hydratedDraft,
    shufflerState: hydratedShuffler,
    updatedAt: typeof obj.updatedAt === 'number' ? obj.updatedAt : 0,
    clientId: typeof obj.clientId === 'string' ? obj.clientId : '',
  };
}

export function computeLiveStateHash(
  appState: AppState,
  matchDraft: MatchDraftState,
  shufflerState: ShufflerState
): string {
  return JSON.stringify(
    sanitizeForFirebase({
      appState,
      matchDraft,
      shufflerState,
    })
  );
}

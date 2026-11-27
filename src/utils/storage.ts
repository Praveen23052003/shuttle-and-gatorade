import type { AppState, Match } from '../types';
import {
  computeNetPairwiseDebts,
  createInitialState,
  STORAGE_KEY,
  validateStateSchema,
} from './engine';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      saveAppState(initial);
      return initial;
    }

    const parsed = JSON.parse(raw);
    if (validateStateSchema(parsed)) {
      // Ensure tournaments array exists
      if (!parsed.tournaments) {
        parsed.tournaments = [];
      }
      // Ensure Manju exists in players list
      const hasManju = parsed.players.some((p: { name: string }) => p.name.toLowerCase() === 'manju');
      if (!hasManju) {
        parsed.players.push({
          id: `p_8_manju`,
          name: 'Manju',
          createdAt: Date.now(),
          archived: false,
        });
        saveAppState(parsed);
      }
      return parsed;
    }
    console.warn('Invalid schema detected in localStorage. Reverting to initial state.');
  } catch (err) {
    console.error('Failed to load state from localStorage:', err);
  }

  const fresh = createInitialState();
  saveAppState(fresh);
  return fresh;
}

export function saveAppState(state: AppState): void {
  try {
    const serialized = JSON.stringify(state);
    localStorage.setItem(STORAGE_KEY, serialized);
  } catch (err) {
    console.error('Failed to save state to localStorage:', err);
  }
}

export function getStorageUsage(): {
  bytes: number;
  kb: string;
  percent: number;
  playersCount: number;
  matchesCount: number;
  settlementsCount: number;
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || '';
    // String in JS is UTF-16, so byte length is roughly 2 bytes per char
    const bytes = raw.length * 2;
    const kb = (bytes / 1024).toFixed(2);
    // Standard localStorage limit is ~5MB (5,242,880 bytes)
    const maxBytes = 5 * 1024 * 1024;
    const percent = Math.min(100, Math.max(0.1, (bytes / maxBytes) * 100));

    let parsed: AppState | null = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      // ignore
    }

    return {
      bytes,
      kb,
      percent: parseFloat(percent.toFixed(2)),
      playersCount: parsed?.players?.length || 0,
      matchesCount: parsed?.matches?.length || 0,
      settlementsCount: parsed?.settlements?.length || 0,
    };
  } catch {
    return {
      bytes: 0,
      kb: '0.00',
      percent: 0,
      playersCount: 0,
      matchesCount: 0,
      settlementsCount: 0,
    };
  }
}

/**
 * Clean settled history while preserving all active players and unpaid Gatorade debts.
 * Computes active net debts, compresses them into minimal baseline match records,
 * and clears out old settled logs.
 */
export function clearSettledHistory(state: AppState): AppState {
  const activeDebts = computeNetPairwiseDebts(state.players, state.matches, state.settlements);
  const now = Date.now();

  // Create baseline matches for remaining active unpaid debts
  const baselineMatches: Match[] = activeDebts.map((debt, index) => {
    // Generate a synthetic match representing this carried-over balance
    return {
      id: `carried_${now}_${index}`,
      timestamp: now,
      teamA: {
        slot1PlayerId: debt.creditorId, // Winner slot 1
        slot2PlayerId: debt.creditorId,
      },
      teamB: {
        slot1PlayerId: debt.debtorId,   // Loser slot 1
        slot2PlayerId: debt.debtorId,
      },
      winner: 'teamA',
      stake: debt.amount,
      mode: 'strict_slots',
      notes: `Carried forward balance before history cleanup: ${debt.debtorName} owes ${debt.creditorName}`,
      debtsGenerated: [
        {
          debtorId: debt.debtorId,
          creditorId: debt.creditorId,
          amount: debt.amount,
        },
      ],
    };
  });

  const newState: AppState = {
    version: 1,
    players: state.players,
    matches: baselineMatches,
    settlements: [],
    tournaments: state.tournaments || [],
  };

  saveAppState(newState);
  return newState;
}

/**
 * Complete reset to fresh season
 */
export function clearAllData(): AppState {
  const fresh = createInitialState();
  saveAppState(fresh);
  return fresh;
}

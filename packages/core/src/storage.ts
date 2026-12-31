import { createInitialAccount } from './engines.js';
import type { MaraAccountState } from './types.js';

const STORAGE_KEY = 'mara_trading_state_v1';

export function loadAccountState(): MaraAccountState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialAccount();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAccount();
    const parsed = JSON.parse(raw) as MaraAccountState;
    if (!parsed || typeof parsed.cashBalance !== 'number') {
      return createInitialAccount();
    }
    return parsed;
  } catch {
    return createInitialAccount();
  }
}

export function saveAccountState(state: MaraAccountState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function exportAccountJson(state: MaraAccountState): string {
  return JSON.stringify(state, null, 2);
}

export function parseAccountJson(json: string): MaraAccountState | null {
  try {
    const parsed = JSON.parse(json) as MaraAccountState;
    if (
      parsed &&
      typeof parsed.cashBalance === 'number' &&
      typeof parsed.startingBalance === 'number' &&
      Array.isArray(parsed.trades)
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

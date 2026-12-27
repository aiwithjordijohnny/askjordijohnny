import { Board, SavedItem, UserPreferences } from '../types';
import { INITIAL_BOARDS, INITIAL_SAVED_ITEMS } from '../data/initialData';

const BOARDS_KEY = 'say_it_better_boards_v1';
const SAVED_ITEMS_KEY = 'say_it_better_saved_items_v1';
const USER_PREFS_KEY = 'say_it_better_prefs_v1';

export function getStoredBoards(): Board[] {
  try {
    const raw = localStorage.getItem(BOARDS_KEY);
    if (!raw) {
      localStorage.setItem(BOARDS_KEY, JSON.stringify(INITIAL_BOARDS));
      return INITIAL_BOARDS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_BOARDS;
  }
}

export function saveStoredBoards(boards: Board[]): void {
  try {
    localStorage.setItem(BOARDS_KEY, JSON.stringify(boards));
  } catch (err) {
    console.error('Failed to save boards to localStorage:', err);
    throw new Error('Storage error: Unable to save board to browser storage.');
  }
}

export function getStoredSavedItems(): SavedItem[] {
  try {
    const raw = localStorage.getItem(SAVED_ITEMS_KEY);
    if (!raw) {
      localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(INITIAL_SAVED_ITEMS));
      return INITIAL_SAVED_ITEMS;
    }
    return JSON.parse(raw);
  } catch {
    return INITIAL_SAVED_ITEMS;
  }
}

export function saveStoredSavedItems(items: SavedItem[]): void {
  try {
    localStorage.setItem(SAVED_ITEMS_KEY, JSON.stringify(items));
  } catch (err) {
    console.error('Failed to save items to localStorage:', err);
    throw new Error('Storage error: Unable to save response to browser storage.');
  }
}

export function getStoredUserPrefs(): UserPreferences {
  try {
    const raw = localStorage.getItem(USER_PREFS_KEY);
    if (!raw) {
      const defaultPrefs: UserPreferences = {
        name: 'Jordan M.',
        communicationStyle: 'Direct with High Empathy',
        defaultRecipient: 'Colleague / Boss',
        defaultObjective: 'Set a Boundary',
        preferredLevel: 'best',
      };
      localStorage.setItem(USER_PREFS_KEY, JSON.stringify(defaultPrefs));
      return defaultPrefs;
    }
    return JSON.parse(raw);
  } catch {
    return {
      name: 'Jordan M.',
      communicationStyle: 'Direct with High Empathy',
      defaultRecipient: 'Colleague / Boss',
      defaultObjective: 'Set a Boundary',
      preferredLevel: 'best',
    };
  }
}

export function saveStoredUserPrefs(prefs: UserPreferences): void {
  try {
    localStorage.setItem(USER_PREFS_KEY, JSON.stringify(prefs));
  } catch (err) {
    console.error('Failed to save preferences:', err);
  }
}

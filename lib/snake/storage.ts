import type {GameMode, HighScoreEntry, StoredArcadeData} from './types';

export const STORAGE_KEY = 'viper84_arcade_data_v1';
export const MAX_LEADERBOARD_ENTRIES = 10;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function createDefaultLeaderboard(): HighScoreEntry[] {
  return [
    {
      id: 'seed-arc',
      initials: 'ARC',
      score: 120,
      apples: 10,
      level: 3,
      mode: 'classic',
      createdAt: '1984-06-14T00:00:00.000Z',
      isDefault: true,
    },
    {
      id: 'seed-zap',
      initials: 'ZAP',
      score: 70,
      apples: 6,
      level: 2,
      mode: 'turbo',
      createdAt: '1984-06-12T00:00:00.000Z',
      isDefault: true,
    },
    {
      id: 'seed-bit',
      initials: 'BIT',
      score: 30,
      apples: 3,
      level: 1,
      mode: 'classic',
      createdAt: '1984-06-10T00:00:00.000Z',
      isDefault: true,
    },
  ];
}

export function createInitialArcadeData(withSeeds = true): StoredArcadeData {
  return {
    bestScore: 0,
    bestByMode: {
      classic: 0,
      turbo: 0,
      wrap: 0,
    },
    lastInitials: '',
    leaderboard: withSeeds ? createDefaultLeaderboard() : [],
  };
}

export function sanitizeInitials(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 3);
}

export function validateInitials(raw: string): {
  valid: boolean;
  cleaned: string;
  error: string | null;
} {
  const cleaned = sanitizeInitials(raw);
  if (cleaned.length === 0) {
    return {
      valid: false,
      cleaned,
      error: 'Enter 1 to 3 letters or numbers for your arcade tag.',
    };
  }
  return {
    valid: true,
    cleaned,
    error: null,
  };
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isValidMode(mode: unknown): mode is GameMode {
  return mode === 'classic' || mode === 'turbo' || mode === 'wrap';
}

function sanitizeLoadedEntry(value: unknown): HighScoreEntry | null {
  if (!value || typeof value !== 'object') return null;
  const e = value as Record<string, unknown>;
  if (
    typeof e.id !== 'string' ||
    typeof e.initials !== 'string' ||
    typeof e.score !== 'number' ||
    !Number.isFinite(e.score) ||
    e.score < 0 ||
    typeof e.apples !== 'number' ||
    !Number.isFinite(e.apples) ||
    typeof e.level !== 'number' ||
    !Number.isFinite(e.level) ||
    !isValidMode(e.mode) ||
    typeof e.createdAt !== 'string'
  ) {
    return null;
  }

  const cleanedInitials = sanitizeInitials(e.initials);
  if (cleanedInitials.length === 0) return null;

  return {
    id: e.id.slice(0, 64),
    initials: cleanedInitials,
    score: Math.min(9999999, Math.max(0, Math.floor(e.score))),
    apples: Math.min(400, Math.max(0, Math.floor(e.apples))),
    level: Math.min(999, Math.max(1, Math.floor(e.level))),
    mode: e.mode,
    createdAt: e.createdAt.slice(0, 40),
    isDefault: Boolean(e.isDefault),
  };
}

export function loadArcadeData(storage?: StorageLike | null): StoredArcadeData {
  const store = storage === undefined ? getBrowserStorage() : storage;
  if (!store) return createInitialArcadeData(true);

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return createInitialArcadeData(true);
    const parsed = JSON.parse(raw) as Partial<StoredArcadeData>;
    const leaderboard = Array.isArray(parsed.leaderboard)
      ? parsed.leaderboard
          .map(sanitizeLoadedEntry)
          .filter((item): item is HighScoreEntry => item !== null)
          .slice(0, MAX_LEADERBOARD_ENTRIES)
      : createDefaultLeaderboard();

    const bestByMode: Record<GameMode, number> = {
      classic:
        typeof parsed.bestByMode?.classic === 'number' && parsed.bestByMode.classic >= 0
          ? Math.floor(parsed.bestByMode.classic)
          : 0,
      turbo:
        typeof parsed.bestByMode?.turbo === 'number' && parsed.bestByMode.turbo >= 0
          ? Math.floor(parsed.bestByMode.turbo)
          : 0,
      wrap:
        typeof parsed.bestByMode?.wrap === 'number' && parsed.bestByMode.wrap >= 0
          ? Math.floor(parsed.bestByMode.wrap)
          : 0,
    };

    const bestScore = Math.max(
      typeof parsed.bestScore === 'number' && parsed.bestScore >= 0
        ? Math.floor(parsed.bestScore)
        : 0,
      bestByMode.classic,
      bestByMode.turbo,
      bestByMode.wrap
    );

    return {
      bestScore,
      bestByMode,
      lastInitials:
        typeof parsed.lastInitials === 'string'
          ? sanitizeInitials(parsed.lastInitials)
          : '',
      leaderboard,
    };
  } catch {
    return createInitialArcadeData(true);
  }
}

export function saveArcadeData(
  data: StoredArcadeData,
  storage?: StorageLike | null
): void {
  const store = storage === undefined ? getBrowserStorage() : storage;
  if (!store) return;
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private mode write restrictions cleanly
  }
}

export function recordPersonalBest(
  data: StoredArcadeData,
  score: number,
  mode: GameMode
): {data: StoredArcadeData; isNewBest: boolean} {
  const normalizedScore = Math.max(0, Math.floor(score));
  const isNewBest = normalizedScore > 0 && normalizedScore > data.bestScore;
  const modeBest = Math.max(data.bestByMode[mode], normalizedScore);
  const bestScore = Math.max(data.bestScore, normalizedScore);

  if (bestScore === data.bestScore && modeBest === data.bestByMode[mode]) {
    return {data, isNewBest: false};
  }

  return {
    isNewBest,
    data: {
      ...data,
      bestScore,
      bestByMode: {
        ...data.bestByMode,
        [mode]: modeBest,
      },
    },
  };
}

export function qualifiesForLeaderboard(
  data: StoredArcadeData,
  score: number
): boolean {
  if (score <= 0) return false;
  if (data.leaderboard.length < MAX_LEADERBOARD_ENTRIES) return true;
  const lowest = data.leaderboard[data.leaderboard.length - 1];
  return score > lowest.score;
}

export function addLeaderboardEntry(
  data: StoredArcadeData,
  entryInput: {
    initials: string;
    score: number;
    apples: number;
    level: number;
    mode: GameMode;
    createdAt?: string;
    id?: string;
  }
): {data: StoredArcadeData; entry: HighScoreEntry; rank: number} {
  const initials = sanitizeInitials(entryInput.initials);
  const entry: HighScoreEntry = {
    id:
      entryInput.id ??
      `score-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    initials,
    score: Math.max(0, Math.floor(entryInput.score)),
    apples: Math.max(0, Math.floor(entryInput.apples)),
    level: Math.max(1, Math.floor(entryInput.level)),
    mode: entryInput.mode,
    createdAt: entryInput.createdAt ?? new Date().toISOString(),
    isDefault: false,
  };

  const combined = [...data.leaderboard, entry]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.apples !== a.apples) return b.apples - a.apples;
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, MAX_LEADERBOARD_ENTRIES);

  const rank = combined.findIndex((item) => item.id === entry.id) + 1;
  const {data: updatedBest} = recordPersonalBest(data, entry.score, entry.mode);

  return {
    entry,
    rank,
    data: {
      ...updatedBest,
      lastInitials: initials,
      leaderboard: combined,
    },
  };
}

export function clearArcadeScores(storage?: StorageLike | null): StoredArcadeData {
  const empty = createInitialArcadeData(false);
  saveArcadeData(empty, storage);
  return empty;
}

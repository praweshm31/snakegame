import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addLeaderboardEntry,
  clearArcadeScores,
  loadArcadeData,
  MAX_LEADERBOARD_ENTRIES,
  qualifiesForLeaderboard,
  recordPersonalBest,
  saveArcadeData,
  validateInitials,
  type StorageLike,
} from './storage';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

test('validateInitials rejects empty input and cleans valid arcade tags', () => {
  assert.equal(validateInitials('').valid, false);
  assert.equal(validateInitials('   !!! ').valid, false);

  const valid = validateInitials('neo99');
  assert.equal(valid.valid, true);
  assert.equal(valid.cleaned, 'NEO');
});

test('personal best and leaderboard persist cleanly through storage roundtrip', () => {
  const store = createMemoryStorage();
  let data = loadArcadeData(store);
  assert.equal(data.bestScore, 0);
  assert.equal(data.leaderboard.length, 3);

  const bestUpdate = recordPersonalBest(data, 150, 'classic');
  assert.equal(bestUpdate.isNewBest, true);
  data = bestUpdate.data;
  assert.equal(data.bestScore, 150);
  assert.equal(data.bestByMode.classic, 150);

  const added = addLeaderboardEntry(data, {
    initials: 'neo',
    score: 210,
    apples: 15,
    level: 4,
    mode: 'turbo',
    createdAt: '2026-12-25T00:00:00.000Z',
  });
  assert.equal(added.rank, 1);
  assert.equal(added.entry.initials, 'NEO');
  assert.equal(added.data.bestScore, 210);

  saveArcadeData(added.data, store);
  const reloaded = loadArcadeData(store);
  assert.equal(reloaded.bestScore, 210);
  assert.equal(reloaded.lastInitials, 'NEO');
  assert.equal(reloaded.leaderboard[0].initials, 'NEO');
  assert.equal(reloaded.leaderboard[0].score, 210);
});

test('leaderboard caps at 10 entries and clearArcadeScores empties storage cleanly', () => {
  const store = createMemoryStorage();
  let data = clearArcadeScores(store);
  assert.equal(data.leaderboard.length, 0);
  assert.equal(data.bestScore, 0);

  for (let i = 1; i <= 12; i++) {
    const res = addLeaderboardEntry(data, {
      initials: `P${i}`,
      score: i * 10,
      apples: i,
      level: 1,
      mode: 'classic',
    });
    data = res.data;
  }

  assert.equal(data.leaderboard.length, MAX_LEADERBOARD_ENTRIES);
  assert.equal(data.leaderboard[0].score, 120);
  assert.equal(data.leaderboard[9].score, 30);
  assert.equal(qualifiesForLeaderboard(data, 20), false);
  assert.equal(qualifiesForLeaderboard(data, 35), true);

  const cleared = clearArcadeScores(store);
  assert.equal(cleared.leaderboard.length, 0);
  assert.equal(loadArcadeData(store).leaderboard.length, 0);
});

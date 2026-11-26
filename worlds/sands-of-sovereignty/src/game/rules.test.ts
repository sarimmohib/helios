import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAMPIONS,
  CHAMPION_ORDER,
  STORM_INITIAL_RADIUS,
  STORM_MIN_RADIUS,
  computeStormRadius,
  evaluateBattleRoyaleState,
  groundHeightAt,
  pushOutOfObstacles,
  resolveMeleeHit,
} from './rules';

test('roster contains all four requested archetypes', () => {
  assert.deepEqual(CHAMPION_ORDER, ['ottoman', 'marvel', 'viking', 'pharaoh']);
  assert.equal(CHAMPIONS.ottoman.faction, 'Ottoman Empire');
  assert.equal(CHAMPIONS.marvel.faction, 'Vanguard Sentinel');
  assert.equal(CHAMPIONS.viking.faction, 'Northern Clans');
  assert.equal(CHAMPIONS.pharaoh.faction, 'Ancient Dynasty');
});

test('central sandstone plaza is level at y=0 and outer dunes vary in height', () => {
  assert.equal(groundHeightAt(0, 0, 0), 0);
  assert.equal(groundHeightAt(8, -8, 1.5), 0);
  const duneA = groundHeightAt(32, 32, 0);
  const duneB = groundHeightAt(32, 32, 2.2);
  assert.notEqual(duneA, duneB);
  const outerDune = groundHeightAt(76, 0, 0);
  assert.ok(outerDune >= -0.35 && outerDune <= 5.5, 'outer desert dunes roll smoothly toward horizon');
});

test('sandstorm radius starts wide and contracts smoothly to final arena ring', () => {
  assert.equal(computeStormRadius(0), STORM_INITIAL_RADIUS);
  assert.equal(computeStormRadius(4), STORM_INITIAL_RADIUS);
  const mid = computeStormRadius(50);
  assert.ok(mid < STORM_INITIAL_RADIUS && mid > STORM_MIN_RADIUS);
  assert.equal(computeStormRadius(200), STORM_MIN_RADIUS);
});

test('melee hit resolution handles normal hits, guarding, and timed parries', () => {
  const normal = resolveMeleeHit({
    baseDamage: 25,
    defenderDefense: 0.2,
    isGuarding: false,
    guardElapsedSec: 0,
  });
  assert.equal(normal.damage, 20);
  assert.equal(normal.parried, false);

  const guarded = resolveMeleeHit({
    baseDamage: 25,
    defenderDefense: 0.2,
    isGuarding: true,
    guardElapsedSec: 0.6,
  });
  assert.ok(guarded.damage < normal.damage);
  assert.equal(guarded.parried, false);

  const parried = resolveMeleeHit({
    baseDamage: 25,
    defenderDefense: 0.2,
    isGuarding: true,
    guardElapsedSec: 0.1,
  });
  assert.equal(parried.parried, true);
  assert.ok(parried.damage <= 3);
});

test('obstacle collision pushes actors out of pyramids and keeps them in bounds', () => {
  const pushed = pushOutOfObstacles(0, -38, 1.0);
  const distToGrandPyramid = Math.hypot(pushed.x - 0, pushed.z - -38);
  assert.ok(distToGrandPyramid >= 14.4);

  const clamped = pushOutOfObstacles(120, 0, 1.0);
  assert.ok(Math.hypot(clamped.x, clamped.z) <= 71.1);
});

test('battle royale evaluation detects final duel and crown winner', () => {
  const duelState = evaluateBattleRoyaleState([
    { id: 'p1', name: 'Bayezid', isPlayer: true, alive: true, hp: 90, eliminations: 3 },
    { id: 'ai1', name: 'Ragnar', isPlayer: false, alive: true, hp: 50, eliminations: 2 },
    { id: 'ai2', name: 'Aegis', isPlayer: false, alive: false, hp: 0, eliminations: 1 },
  ]);
  assert.equal(duelState.aliveCount, 2);
  assert.equal(duelState.isFinalDuel, true);
  assert.equal(duelState.winnerId, null);

  const crownState = evaluateBattleRoyaleState([
    { id: 'p1', name: 'Bayezid', isPlayer: true, alive: true, hp: 70, eliminations: 4 },
    { id: 'ai1', name: 'Ragnar', isPlayer: false, alive: false, hp: 0, eliminations: 2 },
  ]);
  assert.equal(crownState.aliveCount, 1);
  assert.equal(crownState.winnerId, 'p1');
  assert.equal(crownState.playerPlacement, 1);
});

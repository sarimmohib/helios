import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeJackpotMetrics,
  createInitialVaultState,
  inspectSpecimen,
  normalizeAnswer,
  revealStageHint,
  selectUnlockedStage,
  submitRiddleAnswer,
  unlockOuterVault,
} from './progression';

test('normalizeAnswer trims, lowercases, and strips punctuation', () => {
  assert.equal(normalizeAnswer('  IRON! '), 'iron');
  assert.equal(normalizeAnswer('Silicon   Dioxide.'), 'silicon dioxide');
  assert.equal(normalizeAnswer('Void-Obsidian'), 'void-obsidian');
});

test('autostart skips outer vault directly to lab1', () => {
  const initial = createInitialVaultState(true, 1000);
  assert.equal(initial.currentStage, 'lab1');
  assert.equal(initial.vaultDoorOpen, true);
  assert.equal(initial.highestUnlockedIndex, 1);
});

test('full progression from vault -> lab1 -> lab2 -> lab3 -> lab4 -> file000 -> jackpot', () => {
  let state = createInitialVaultState(false, 1000);
  assert.equal(state.currentStage, 'vault');

  state = unlockOuterVault(state, 2000);
  assert.equal(state.currentStage, 'lab1');
  assert.equal(state.vaultDoorOpen, true);

  // Wrong answer stays on lab1 and records error
  const badAttempt = submitRiddleAnswer(state, 'copper', 3000);
  assert.equal(badAttempt.solved, false);
  assert.equal(badAttempt.nextState.currentStage, 'lab1');
  assert.equal(badAttempt.nextState.wrongAttemptsOnCurrent, 1);
  assert.ok(badAttempt.nextState.lastError);
  state = badAttempt.nextState;

  // Empty answer does not increment attempts and prompts user
  const emptyAttempt = submitRiddleAnswer(state, '   ', 3500);
  assert.equal(emptyAttempt.solved, false);
  assert.equal(emptyAttempt.nextState.attemptsCount, 1);
  assert.ok(emptyAttempt.nextState.lastError);

  // Solve Lab 1 -> Lab 2
  const s1 = submitRiddleAnswer(state, 'Iron', 4000);
  assert.equal(s1.solved, true);
  assert.equal(s1.nextState.currentStage, 'lab2');
  state = s1.nextState;

  // Solve Lab 2 -> Lab 3
  const s2 = submitRiddleAnswer(state, 'QUARTZ', 5000);
  assert.equal(s2.solved, true);
  assert.equal(s2.nextState.currentStage, 'lab3');
  state = s2.nextState;

  // Solve Lab 3 -> Lab 4
  const s3 = submitRiddleAnswer(state, 'phosphorus', 6000);
  assert.equal(s3.solved, true);
  assert.equal(s3.nextState.currentStage, 'lab4');
  state = s3.nextState;

  // Solve Lab 4 -> FILE000
  const s4 = submitRiddleAnswer(state, 'obsidian', 7000);
  assert.equal(s4.solved, true);
  assert.equal(s4.nextState.currentStage, 'file000');
  state = s4.nextState;

  // Solve FILE000 -> JACKPOT
  const s5 = submitRiddleAnswer(state, 'ore', 12000);
  assert.equal(s5.solved, true);
  assert.equal(s5.triggeredJackpot, true);
  assert.equal(s5.nextState.currentStage, 'jackpot');
  state = s5.nextState;

  const metrics = computeJackpotMetrics(state);
  assert.equal(metrics.clearTimeSeconds, 10);
  assert.equal(metrics.labsCleared, 5);
  assert.equal(metrics.totalAttempts, 6);
});

test('cannot jump to locked stage, can revisit unlocked stage', () => {
  let state = createInitialVaultState(true, 1000);
  state = submitRiddleAnswer(state, 'iron', 2000).nextState;
  assert.equal(state.currentStage, 'lab2');

  // Locked lab4 ignored
  const lockedTry = selectUnlockedStage(state, 'lab4');
  assert.equal(lockedTry.currentStage, 'lab2');

  // Unlocked lab1 allowed
  const revisitTry = selectUnlockedStage(state, 'lab1');
  assert.equal(revisitTry.currentStage, 'lab1');
});

test('specimen inspection and hint tracking avoid duplicates', () => {
  let state = createInitialVaultState(true, 1000);
  state = inspectSpecimen(state, 'lab1-crucible');
  state = inspectSpecimen(state, 'lab1-crucible');
  assert.equal(state.inspectedSpecimens.length, 1);

  state = revealStageHint(state, 'lab1');
  state = revealStageHint(state, 'lab1');
  assert.equal(state.hintsRevealed.length, 1);
});

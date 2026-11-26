import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp,
  computeNormalizedPointer,
  computeSwipeDirection,
} from './pointerMotion';

test('clamp constrains values to [min, max]', () => {
  assert.equal(clamp(-5, 0, 1), 0);
  assert.equal(clamp(0.4, 0, 1), 0.4);
  assert.equal(clamp(9, 0, 1), 1);
});

test('computeNormalizedPointer maps center, corners, and zero-size rects safely', () => {
  const rect = { left: 100, top: 200, width: 400, height: 200 };

  const center = computeNormalizedPointer(300, 300, rect);
  assert.deepEqual(center, { nx: 0, ny: 0, percentX: 50, percentY: 50 });

  const topLeft = computeNormalizedPointer(100, 200, rect);
  assert.deepEqual(topLeft, { nx: -1, ny: -1, percentX: 0, percentY: 0 });

  const outsideRight = computeNormalizedPointer(900, 500, rect);
  assert.deepEqual(outsideRight, { nx: 1, ny: 1, percentX: 100, percentY: 100 });

  const emptyRect = computeNormalizedPointer(50, 50, {
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  });
  assert.deepEqual(emptyRect, { nx: 0, ny: 0, percentX: 50, percentY: 50 });
});

test('computeSwipeDirection identifies horizontal swipes above threshold', () => {
  assert.equal(computeSwipeDirection(-60, 10), 1);
  assert.equal(computeSwipeDirection(60, -15), -1);
  assert.equal(computeSwipeDirection(-25, 5), 0);
  assert.equal(computeSwipeDirection(-50, 80), 0);
});

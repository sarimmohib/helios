import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAxisLabelPosition,
  computeRadarPolygonPoints,
  computeRingPolygonPoints,
  formatSkillTier,
  polarToCartesian,
  stepSlideIndex,
} from './sportsRadar';

test('polarToCartesian places top angle at (cx, cy - radius)', () => {
  const top = polarToCartesian(200, 200, 100, -Math.PI / 2);
  assert.equal(top.x, 200);
  assert.equal(top.y, 100);
});

test('computeRadarPolygonPoints clamps values and preserves vertex count', () => {
  const result = computeRadarPolygonPoints([5, 4, 3, 2.5, 2.5, 1.5], 5, 200, 200, 140);
  assert.equal(result.points.length, 6);
  // First vertex (Tennis = 5/5) should be directly at top (200, 60)
  assert.equal(result.points[0].x, 200);
  assert.equal(result.points[0].y, 60);
  assert.equal(result.points[0].ratio, 1);
  // Bottom vertex (index 3 = Badminton 2.5/5) should be halfway down (200, 270)
  assert.equal(result.points[3].x, 200);
  assert.equal(result.points[3].y, 270);
  assert.equal(result.points[3].ratio, 0.5);
});

test('computeRingPolygonPoints generates valid polygon string for hexagon rings', () => {
  const ring = computeRingPolygonPoints(5, 5, 6, 200, 200, 100);
  const vertices = ring.split(' ');
  assert.equal(vertices.length, 6);
  assert.equal(vertices[0], '200,100');
});

test('computeAxisLabelPosition assigns appropriate SVG text anchors', () => {
  const top = computeAxisLabelPosition(0, 6, 200, 200, 160);
  const rightTop = computeAxisLabelPosition(1, 6, 200, 200, 160);
  const leftTop = computeAxisLabelPosition(5, 6, 200, 200, 160);
  assert.equal(top.textAnchor, 'middle');
  assert.equal(rightTop.textAnchor, 'start');
  assert.equal(leftTop.textAnchor, 'end');
});

test('stepSlideIndex wraps cleanly in both forward and backward directions', () => {
  assert.equal(stepSlideIndex(0, 4, -1), 3);
  assert.equal(stepSlideIndex(3, 4, 1), 0);
  assert.equal(stepSlideIndex(1, 4, 2), 3);
  assert.equal(stepSlideIndex(0, 0, 1), 0);
});

test('formatSkillTier maps requested skill values to expected labels', () => {
  assert.equal(formatSkillTier(5.0), 'Full Level');
  assert.equal(formatSkillTier(4.0), 'Level 4 · High');
  assert.equal(formatSkillTier(3.0), 'Level 3 · Solid');
  assert.equal(formatSkillTier(2.5), 'Average');
  assert.equal(formatSkillTier(1.5), 'Low');
});

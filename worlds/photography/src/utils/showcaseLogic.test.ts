import test from 'node:test';
import assert from 'node:assert/strict';
import { PHOTO_PLATES, DISCIPLINE_PROFILES } from './skillsData';
import {
  computePointerTilt,
  filterPlatesByDiscipline,
  getAdjacentPlateIndex,
  getDisciplineCounts,
  interpolateAtmosphericMood,
} from './showcaseLogic';

test('dataset includes all 22 unique photography plates and 4 disciplines', () => {
  assert.equal(PHOTO_PLATES.length, 22);
  assert.equal(DISCIPLINE_PROFILES.length, 4);
  const srcs = new Set(PHOTO_PLATES.map((p) => p.src));
  assert.equal(srcs.size, 22);
});

test('filterPlatesByDiscipline filters accurately and preserves total count', () => {
  const all = filterPlatesByDiscipline(PHOTO_PLATES, 'all');
  assert.equal(all.length, 22);

  const storm = filterPlatesByDiscipline(PHOTO_PLATES, 'storm-sky');
  const lunar = filterPlatesByDiscipline(PHOTO_PLATES, 'lunar-eclipse');
  const twilight = filterPlatesByDiscipline(PHOTO_PLATES, 'twilight-geometry');
  const nocturnal = filterPlatesByDiscipline(PHOTO_PLATES, 'nocturnal-light');

  assert.equal(storm.length + lunar.length + twilight.length + nocturnal.length, 22);
  assert.ok(storm.every((p) => p.discipline === 'storm-sky'));
});

test('getDisciplineCounts sums cleanly to 22', () => {
  const counts = getDisciplineCounts(PHOTO_PLATES);
  assert.equal(counts.all, 22);
  assert.equal(
    counts['storm-sky'] +
      counts['lunar-eclipse'] +
      counts['twilight-geometry'] +
      counts['nocturnal-light'],
    22,
  );
});

test('getAdjacentPlateIndex wraps cleanly in both directions', () => {
  assert.equal(getAdjacentPlateIndex(0, 22, 'prev'), 21);
  assert.equal(getAdjacentPlateIndex(21, 22, 'next'), 0);
  assert.equal(getAdjacentPlateIndex(5, 22, 'next'), 6);
  assert.equal(getAdjacentPlateIndex(0, 0, 'next'), -1);
});

test('computePointerTilt clamps coordinates and computes opposing axes', () => {
  const center = computePointerTilt(0, 0, 10);
  assert.deepEqual(center, { rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });

  const clamped = computePointerTilt(5, -3, 10);
  assert.equal(clamped.rotateX, 10);
  assert.equal(clamped.rotateY, 10);
  assert.equal(clamped.glowX, 100);
  assert.equal(clamped.glowY, 0);
});

test('interpolateAtmosphericMood blends smoothly across scroll progress', () => {
  const start = interpolateAtmosphericMood(0);
  assert.equal(start.chapterLabel, 'Storm Indigo');

  const mid = interpolateAtmosphericMood(0.35);
  assert.equal(mid.chapterLabel, 'Lunar Crimson');

  const end = interpolateAtmosphericMood(1.5);
  assert.equal(end.chapterLabel, 'Nocturne Teal');
  assert.ok(end.accentRgb[2] > 0.9);
});

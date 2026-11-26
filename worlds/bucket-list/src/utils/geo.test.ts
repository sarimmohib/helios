import test from 'node:test';
import assert from 'node:assert/strict';
import {
  latLngToVector3,
  getCameraPositionForLatLng,
  computeHemisphereDot,
  greatCircleDistanceKm,
  formatCoordinates,
  celsiusToFahrenheit,
  formatTempRange,
  getAdjacentDestination,
  getResponsiveCameraDistance,
} from './geo';
import {
  filterDestinations,
  computeBucketListStats,
  toggleIdInList,
  resolveDestinationSelection,
} from './travelFilters';
import { DESTINATIONS } from '../data/destinations';

test('latLngToVector3 maps prime meridian equator to +X axis', () => {
  const v = latLngToVector3(0, 0, 2);
  assert.ok(Math.abs(v.x - 2) < 1e-6);
  assert.ok(Math.abs(v.y) < 1e-6);
  assert.ok(Math.abs(v.z) < 1e-6);
});

test('latLngToVector3 maps North Pole to +Y and South Pole to -Y', () => {
  const north = latLngToVector3(90, 0, 1.5);
  const south = latLngToVector3(-90, 0, 1.5);
  assert.ok(Math.abs(north.y - 1.5) < 1e-6);
  assert.ok(Math.abs(south.y + 1.5) < 1e-6);
});

test('latLngToVector3 maps +90E longitude to -Z axis', () => {
  const east = latLngToVector3(0, 90, 1);
  assert.ok(Math.abs(east.x) < 1e-6);
  assert.ok(Math.abs(east.y) < 1e-6);
  assert.ok(Math.abs(east.z + 1) < 1e-6);
});

test('computeHemisphereDot distinguishes front and back hemisphere points', () => {
  const cam = getCameraPositionForLatLng(46.02, 7.75, 5);
  const swissNormal = latLngToVector3(46.02, 7.75, 1);
  const antipodeNormal = latLngToVector3(-46.02, -172.25, 1);

  assert.ok(computeHemisphereDot(swissNormal, cam) > 0.99);
  assert.ok(computeHemisphereDot(antipodeNormal, cam) < -0.99);
});

test('greatCircleDistanceKm calculates realistic distance between Rome and Tokyo', () => {
  const km = greatCircleDistanceKm(41.9028, 12.4964, 35.6762, 139.6503);
  assert.ok(km > 9700 && km < 10000, `Expected ~9850km, got ${km}`);
});

test('formatCoordinates and temperature formatting produce crisp output', () => {
  assert.equal(formatCoordinates(43.0828, -79.0742), '43.08° N, 79.07° W');
  assert.equal(formatCoordinates(-33.8568, 151.2153), '33.86° S, 151.22° E');
  assert.equal(celsiusToFahrenheit(0), 32);
  assert.equal(celsiusToFahrenheit(25), 77);
  assert.equal(formatTempRange(-4, 6, 'C'), '-4° – 6°C');
  assert.equal(formatTempRange(0, 25, 'F'), '32° – 77°F');
});

test('all 8 requested bucket list destinations are present with complete galleries and conditions', () => {
  const ids = DESTINATIONS.map((d) => d.id);
  for (const expected of [
    'switzerland',
    'baku',
    'saudi-arabia',
    'tokyo',
    'australia',
    'niagara-falls',
    'abu-dhabi',
    'italy',
  ]) {
    assert.ok(ids.includes(expected), `Missing destination ${expected}`);
  }
  for (const dest of DESTINATIONS) {
    assert.ok(dest.images.length >= 2, `${dest.id} should have at least 2 images`);
    assert.ok(dest.landmarks.length >= 3, `${dest.id} should have at least 3 landmarks`);
    assert.ok(dest.bucketListItems.length >= 3, `${dest.id} should have at least 3 bucket list items`);
    assert.ok(dest.travelConditions.weather.conditionLabel.length > 0);
    assert.ok(dest.travelConditions.entryAndLogistics.visaPolicy.length > 0);
    assert.ok(dest.travelConditions.moneyAndCulture.currencyCode.length > 0);
  }
});

test('filterDestinations filters by region and search query', () => {
  const europe = filterDestinations(DESTINATIONS, 'europe', '');
  assert.equal(europe.length, 3); // Switzerland, Baku, Italy
  const byQuery = filterDestinations(DESTINATIONS, 'all', 'alula');
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, 'saudi-arabia');
});

test('computeBucketListStats and toggleIdInList track visited and task progress', () => {
  let visited = toggleIdInList([], 'tokyo');
  visited = toggleIdInList(visited, 'italy');
  let tasks = toggleIdInList([], 'tk-1');

  const stats = computeBucketListStats(DESTINATIONS, {
    visitedIds: visited,
    completedTaskIds: tasks,
  });

  assert.equal(stats.totalDestinations, 8);
  assert.equal(stats.visitedCount, 2);
  assert.equal(stats.plannedCount, 6);
  assert.equal(stats.completedTasksCount, 1);

  visited = toggleIdInList(visited, 'tokyo');
  assert.deepEqual(visited, ['italy']);
});

test('getAdjacentDestination wraps around cleanly', () => {
  const prevFromFirst = getAdjacentDestination(DESTINATIONS, DESTINATIONS[0].id, 'prev');
  assert.equal(prevFromFirst?.id, DESTINATIONS[DESTINATIONS.length - 1].id);
  const nextFromLast = getAdjacentDestination(
    DESTINATIONS,
    DESTINATIONS[DESTINATIONS.length - 1].id,
    'next'
  );
  assert.equal(nextFromLast?.id, DESTINATIONS[0].id);
});

test('resolveDestinationSelection toggles off when touching the active location again', () => {
  assert.equal(resolveDestinationSelection(null, 'tokyo'), 'tokyo');
  assert.equal(resolveDestinationSelection('tokyo', 'tokyo'), null);
  assert.equal(resolveDestinationSelection('tokyo', 'italy'), 'italy');
});

test('getResponsiveCameraDistance pulls camera back on portrait mobile viewports', () => {
  assert.equal(getResponsiveCameraDistance(4.75, 1.6, false), 4.75);
  const mobileOverview = getResponsiveCameraDistance(4.75, 0.49, false);
  assert.ok(mobileOverview > 6.8, `Expected mobile overview distance > 6.8, got ${mobileOverview}`);
  const mobileFocused = getResponsiveCameraDistance(4.2, 0.49, true);
  assert.ok(mobileFocused > 5.0, `Expected mobile focused distance > 5.0, got ${mobileFocused}`);
});

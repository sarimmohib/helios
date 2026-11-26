export interface RadarPoint {
  x: number;
  y: number;
  value: number;
  ratio: number;
}

export interface AxisLabelPosition {
  x: number;
  y: number;
  textAnchor: 'start' | 'middle' | 'end';
  dominantBaseline: 'auto' | 'middle' | 'hanging';
}

export const RADAR_MAX_LEVEL = 5;

export function polarToCartesian(
  cx: number,
  cy: number,
  radius: number,
  angleRadians: number
): { x: number; y: number } {
  return {
    x: Number((cx + radius * Math.cos(angleRadians)).toFixed(2)),
    y: Number((cy + radius * Math.sin(angleRadians)).toFixed(2)),
  };
}

export function getAxisAngle(index: number, axisCount: number): number {
  if (axisCount <= 0) {
    return -Math.PI / 2;
  }
  return -Math.PI / 2 + (index * 2 * Math.PI) / axisCount;
}

export function computeRadarPolygonPoints(
  values: number[],
  maxScale: number,
  cx: number,
  cy: number,
  maxRadius: number
): { points: RadarPoint[]; pointsString: string } {
  const count = values.length;
  if (count === 0 || maxScale <= 0) {
    return { points: [], pointsString: '' };
  }

  const points: RadarPoint[] = values.map((rawValue, index) => {
    const clamped = Math.max(0, Math.min(maxScale, rawValue));
    const ratio = clamped / maxScale;
    const angle = getAxisAngle(index, count);
    const { x, y } = polarToCartesian(cx, cy, maxRadius * ratio, angle);
    return { x, y, value: clamped, ratio };
  });

  const pointsString = points.map((p) => `${p.x},${p.y}`).join(' ');
  return { points, pointsString };
}

export function computeRingPolygonPoints(
  level: number,
  maxScale: number,
  axisCount: number,
  cx: number,
  cy: number,
  maxRadius: number
): string {
  if (axisCount < 3 || maxScale <= 0) {
    return '';
  }
  const ratio = Math.max(0, Math.min(1, level / maxScale));
  const ringPoints = Array.from({ length: axisCount }, (_, index) => {
    const angle = getAxisAngle(index, axisCount);
    const { x, y } = polarToCartesian(cx, cy, maxRadius * ratio, angle);
    return `${x},${y}`;
  });
  return ringPoints.join(' ');
}

export function computeAxisLabelPosition(
  index: number,
  axisCount: number,
  cx: number,
  cy: number,
  labelRadius: number
): AxisLabelPosition {
  const angle = getAxisAngle(index, axisCount);
  const { x, y } = polarToCartesian(cx, cy, labelRadius, angle);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  let textAnchor: 'start' | 'middle' | 'end' = 'middle';
  if (cos > 0.25) {
    textAnchor = 'start';
  } else if (cos < -0.25) {
    textAnchor = 'end';
  }

  let dominantBaseline: 'auto' | 'middle' | 'hanging' = 'middle';
  if (sin < -0.55) {
    dominantBaseline = 'auto';
  } else if (sin > 0.55) {
    dominantBaseline = 'hanging';
  }

  return { x, y, textAnchor, dominantBaseline };
}

export function stepSlideIndex(
  currentIndex: number,
  totalItems: number,
  delta: number
): number {
  if (totalItems <= 0) {
    return 0;
  }
  return (((currentIndex + delta) % totalItems) + totalItems) % totalItems;
}

export function formatSkillTier(level: number): string {
  if (level >= 4.75) {
    return 'Full Level';
  }
  if (level >= 3.75) {
    return 'Level 4 · High';
  }
  if (level >= 2.75) {
    return 'Level 3 · Solid';
  }
  if (level >= 2.0) {
    return 'Average';
  }
  return 'Low';
}

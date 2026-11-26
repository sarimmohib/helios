import {
  DISCIPLINE_PROFILES,
  type DisciplineId,
  PHOTO_PLATES,
  type PhotoPlate,
} from './skillsData';

export interface AtmosphericMood {
  chapterIndex: number;
  chapterLabel: string;
  primaryRgb: [number, number, number];
  accentRgb: [number, number, number];
  cloudTurbulence: number;
  stormPulse: number;
}

export interface PointerTilt {
  rotateX: number;
  rotateY: number;
  glowX: number;
  glowY: number;
}

export function filterPlatesByDiscipline(
  plates: readonly PhotoPlate[],
  discipline: DisciplineId,
): PhotoPlate[] {
  if (discipline === 'all') {
    return [...plates];
  }
  return plates.filter((plate) => plate.discipline === discipline);
}

export function getDisciplineCounts(
  plates: readonly PhotoPlate[],
): Record<DisciplineId, number> {
  const counts: Record<DisciplineId, number> = {
    all: plates.length,
    'storm-sky': 0,
    'lunar-eclipse': 0,
    'twilight-geometry': 0,
    'nocturnal-light': 0,
  };
  for (const plate of plates) {
    counts[plate.discipline] += 1;
  }
  return counts;
}

export function getAdjacentPlateIndex(
  currentIndex: number,
  total: number,
  direction: 'next' | 'prev',
): number {
  if (total <= 0) return -1;
  const safeIndex = ((currentIndex % total) + total) % total;
  return direction === 'next'
    ? (safeIndex + 1) % total
    : (safeIndex - 1 + total) % total;
}

export function computePointerTilt(
  normX: number,
  normY: number,
  maxDeg = 9,
): PointerTilt {
  const clampedX = Math.max(-1, Math.min(1, normX));
  const clampedY = Math.max(-1, Math.min(1, normY));
  return {
    rotateX: Number((-clampedY * maxDeg).toFixed(3)) || 0,
    rotateY: Number((clampedX * maxDeg).toFixed(3)) || 0,
    glowX: Number(((clampedX * 0.5 + 0.5) * 100).toFixed(2)),
    glowY: Number(((clampedY * 0.5 + 0.5) * 100).toFixed(2)),
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    Number(lerp(a[0], b[0], t).toFixed(4)),
    Number(lerp(a[1], b[1], t).toFixed(4)),
    Number(lerp(a[2], b[2], t).toFixed(4)),
  ];
}

const MOOD_STOPS: Array<{
  stop: number;
  label: string;
  primary: [number, number, number];
  accent: [number, number, number];
  turbulence: number;
  storm: number;
}> = [
  {
    stop: 0,
    label: 'Storm Indigo',
    primary: [0.055, 0.062, 0.12],
    accent: [0.58, 0.38, 0.92],
    turbulence: 0.72,
    storm: 0.85,
  },
  {
    stop: 0.35,
    label: 'Lunar Crimson',
    primary: [0.09, 0.032, 0.045],
    accent: [0.88, 0.28, 0.18],
    turbulence: 0.48,
    storm: 0.35,
  },
  {
    stop: 0.7,
    label: 'Twilight Amber',
    primary: [0.08, 0.055, 0.04],
    accent: [0.91, 0.6, 0.24],
    turbulence: 0.6,
    storm: 0.22,
  },
  {
    stop: 1,
    label: 'Nocturne Teal',
    primary: [0.03, 0.065, 0.095],
    accent: [0.22, 0.74, 0.97],
    turbulence: 0.4,
    storm: 0.18,
  },
];

export function interpolateAtmosphericMood(scrollProgress: number): AtmosphericMood {
  const p = Math.max(0, Math.min(1, Number.isFinite(scrollProgress) ? scrollProgress : 0));
  let lower = MOOD_STOPS[0];
  let upper = MOOD_STOPS[MOOD_STOPS.length - 1];
  let idx = 0;

  for (let i = 0; i < MOOD_STOPS.length - 1; i++) {
    if (p >= MOOD_STOPS[i].stop && p <= MOOD_STOPS[i + 1].stop) {
      lower = MOOD_STOPS[i];
      upper = MOOD_STOPS[i + 1];
      idx = i;
      break;
    }
  }

  const span = Math.max(0.0001, upper.stop - lower.stop);
  const t = Math.max(0, Math.min(1, (p - lower.stop) / span));

  return {
    chapterIndex: t > 0.5 ? idx + 1 : idx,
    chapterLabel: t > 0.5 ? upper.label : lower.label,
    primaryRgb: lerpRgb(lower.primary, upper.primary, t),
    accentRgb: lerpRgb(lower.accent, upper.accent, t),
    cloudTurbulence: Number(lerp(lower.turbulence, upper.turbulence, t).toFixed(4)),
    stormPulse: Number(lerp(lower.storm, upper.storm, t).toFixed(4)),
  };
}

export function getDisciplineName(id: Exclude<DisciplineId, 'all'>): string {
  return DISCIPLINE_PROFILES.find((d) => d.id === id)?.name ?? 'Atmospheric Study';
}

export function getDefaultHeroPlate(): PhotoPlate {
  return PHOTO_PLATES[0];
}

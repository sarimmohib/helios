export type ChampionId = 'ottoman' | 'marvel' | 'viking' | 'pharaoh';

export type GameMode =
  | 'title'
  | 'cutscene_intro'
  | 'playing'
  | 'cutscene_duel'
  | 'cutscene_victory'
  | 'paused'
  | 'gameover';

export interface ChampionSpec {
  id: ChampionId;
  name: string;
  title: string;
  faction: string;
  weaponName: string;
  specialName: string;
  specialDesc: string;
  primaryColor: string;
  accentColor: string;
  maxHp: number;
  speed: number;
  attackDamage: number;
  specialDamage: number;
  specialRadius: number;
  specialCooldown: number;
  defense: number;
  attackRange: number;
}

export const CHAMPIONS: Record<ChampionId, ChampionSpec> = {
  ottoman: {
    id: 'ottoman',
    name: 'Bayezid Pasha',
    title: 'Iron Crescent',
    faction: 'Ottoman Empire',
    weaponName: 'Damascus Kilij & Buckler',
    specialName: 'Crescent Tempest',
    specialDesc: 'Whirling 360° gilded blade storm with heavy knockback',
    primaryColor: '#b91c1c',
    accentColor: '#f59e0b',
    maxHp: 120,
    speed: 8.8,
    attackDamage: 22,
    specialDamage: 38,
    specialRadius: 4.8,
    specialCooldown: 6.5,
    defense: 0.14,
    attackRange: 3.1,
  },
  marvel: {
    id: 'marvel',
    name: 'Aegis Prime',
    title: 'Solar Vanguard',
    faction: 'Vanguard Sentinel',
    weaponName: 'Arc Gauntlets & Photon Edge',
    specialName: 'Repulsor Nova',
    specialDesc: 'Arc-reactor energy blast that shocks and blasts rivals',
    primaryColor: '#dc2626',
    accentColor: '#38bdf8',
    maxHp: 115,
    speed: 9.4,
    attackDamage: 20,
    specialDamage: 36,
    specialRadius: 5.5,
    specialCooldown: 6.0,
    defense: 0.12,
    attackRange: 3.3,
  },
  viking: {
    id: 'viking',
    name: 'Ragnar Stormaxe',
    title: 'Norse Berserker',
    faction: 'Northern Clans',
    weaponName: 'Runic Greataxe & Shield',
    specialName: 'Thunder Leap',
    specialDesc: 'Crushing aerial slam that shakes the shifting sands',
    primaryColor: '#1e3a5f',
    accentColor: '#60a5fa',
    maxHp: 135,
    speed: 8.2,
    attackDamage: 25,
    specialDamage: 42,
    specialRadius: 4.6,
    specialCooldown: 7.0,
    defense: 0.18,
    attackRange: 3.2,
  },
  pharaoh: {
    id: 'pharaoh',
    name: 'Ramses Aurelius',
    title: 'Eternal Sun-King',
    faction: 'Ancient Dynasty',
    weaponName: 'Solar Khopesh & Was Scepter',
    specialName: 'Sunburst Decree',
    specialDesc: 'Scorching solar pillar that damages foes and restores 15 HP',
    primaryColor: '#1d4ed8',
    accentColor: '#fbbf24',
    maxHp: 115,
    speed: 8.9,
    attackDamage: 21,
    specialDamage: 35,
    specialRadius: 4.9,
    specialCooldown: 6.8,
    defense: 0.11,
    attackRange: 3.2,
  },
};

export const CHAMPION_ORDER: ChampionId[] = [
  'ottoman',
  'marvel',
  'viking',
  'pharaoh',
];

export interface ArenaObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
  kind: 'pyramid' | 'obelisk' | 'pillar';
}

// Central Sun Plaza is completely open (radius 18m) so title showcase & spawn face the Grand Neo-Pyramid cleanly.
export const ARENA_OBSTACLES: ArenaObstacle[] = [
  { id: 'grand-pyramid', x: 0, z: -38, radius: 13.5, kind: 'pyramid' },
  { id: 'west-pyramid', x: -39, z: 24, radius: 10.5, kind: 'pyramid' },
  { id: 'east-pyramid', x: 39, z: 24, radius: 10.5, kind: 'pyramid' },
  { id: 'obelisk-nw', x: -19, z: -16, radius: 1.8, kind: 'obelisk' },
  { id: 'obelisk-ne', x: 19, z: -16, radius: 1.8, kind: 'obelisk' },
  { id: 'obelisk-sw', x: -20, z: 16, radius: 1.8, kind: 'obelisk' },
  { id: 'obelisk-se', x: 20, z: 16, radius: 1.8, kind: 'obelisk' },
  { id: 'pillar-w', x: -28, z: -2, radius: 1.6, kind: 'pillar' },
  { id: 'pillar-e', x: 28, z: -2, radius: 1.6, kind: 'pillar' },
  { id: 'pillar-s1', x: -11, z: 27, radius: 1.6, kind: 'pillar' },
  { id: 'pillar-s2', x: 11, z: 27, radius: 1.6, kind: 'pillar' },
];

export const ARENA_MAX_RADIUS = 72;
export const STORM_INITIAL_RADIUS = 64;
export const STORM_MIN_RADIUS = 13;
export const STORM_SHRINK_DURATION = 95; // seconds until final showdown ring
export const STORM_DPS = 6.5;

/**
 * Deterministic terrain height for the modern archaeological desert arena.
 * Central sandstone plaza (r < 17.5m) is flat at y = 0.
 * Shifting desert dunes undulate outside the plaza, rising into natural canyon dunes past r = 64m.
 */
export function groundHeightAt(x: number, z: number, shiftPhase = 0): number {
  const r = Math.hypot(x, z);
  if (r <= 17.5) {
    return 0;
  }

  // Smooth transition out of the sandstone plaza onto the shifting dunes
  const blend = Math.min(1, Math.max(0, (r - 17.5) / 7.5));
  const duneAmp =
    Math.sin(x * 0.085 + shiftPhase * 0.6) * 0.9 +
    Math.cos(z * 0.095 - shiftPhase * 0.45) * 0.85 +
    Math.sin((x + z) * 0.055 + shiftPhase * 0.3) * 0.65;

  // Keep pyramid pads level around the three modern pyramid footprints
  let padFlatFactor = 1;
  for (const obs of ARENA_OBSTACLES) {
    if (obs.kind === 'pyramid') {
      const distToPyr = Math.hypot(x - obs.x, z - obs.z);
      if (distToPyr < obs.radius + 4) {
        const t = Math.max(0, (distToPyr - obs.radius) / 4);
        padFlatFactor = Math.min(padFlatFactor, t);
      }
    }
  }

  // Natural rolling outer dunes without an artificial bowl wall
  const outerDunes =
    r > 58
      ? Math.sin(x * 0.045) * Math.cos(z * 0.045) * 1.4 +
        Math.min(2.6, (r - 58) * 0.045)
      : 0;

  return Math.max(-0.35, duneAmp * blend * padFlatFactor + outerDunes);
}

/**
 * Computes the shrinking sandstorm zone radius in meters as match time progresses.
 */
export function computeStormRadius(matchElapsedSec: number): number {
  if (matchElapsedSec <= 4) {
    return STORM_INITIAL_RADIUS;
  }
  const activeTime = matchElapsedSec - 4;
  const progress = Math.min(1, Math.max(0, activeTime / STORM_SHRINK_DURATION));
  // Smooth ease-in-out contraction curve
  const eased = progress * progress * (3 - 2 * progress);
  return STORM_INITIAL_RADIUS - (STORM_INITIAL_RADIUS - STORM_MIN_RADIUS) * eased;
}

export interface HitCalculationInput {
  baseDamage: number;
  defenderDefense: number;
  isGuarding: boolean;
  guardElapsedSec: number;
  isSpecial?: boolean;
}

export interface HitCalculationResult {
  damage: number;
  parried: boolean;
  knockbackForce: number;
  hitstopSec: number;
}

export function resolveMeleeHit(input: HitCalculationInput): HitCalculationResult {
  const {
    baseDamage,
    defenderDefense,
    isGuarding,
    guardElapsedSec,
    isSpecial = false,
  } = input;

  const isPerfectParry = isGuarding && guardElapsedSec <= 0.24 && !isSpecial;
  if (isPerfectParry) {
    return {
      damage: Math.max(1, Math.round(baseDamage * 0.1)),
      parried: true,
      knockbackForce: 4.5,
      hitstopSec: 0.065,
    };
  }

  const guardMultiplier = isGuarding ? 0.28 : 1.0;
  const defenseMultiplier = 1 - Math.min(0.45, Math.max(0, defenderDefense));
  const rawDamage = baseDamage * defenseMultiplier * guardMultiplier;
  const damage = Math.max(1, Math.round(rawDamage));

  return {
    damage,
    parried: false,
    knockbackForce: isSpecial ? 12.5 : isGuarding ? 3.5 : 7.5,
    hitstopSec: isSpecial ? 0.065 : 0.04,
  };
}

export function pushOutOfObstacles(
  x: number,
  z: number,
  actorRadius = 0.85,
): { x: number; z: number } {
  let nx = x;
  let nz = z;

  for (const obs of ARENA_OBSTACLES) {
    const dx = nx - obs.x;
    const dz = nz - obs.z;
    const minDist = obs.radius + actorRadius;
    const dist = Math.hypot(dx, dz);
    if (dist < minDist) {
      const ux = dist > 0.0001 ? dx / dist : 0;
      const uz = dist > 0.0001 ? dz / dist : 1;
      nx = obs.x + ux * minDist;
      nz = obs.z + uz * minDist;
    }
  }

  // Clamp inside outer desert canyon rim
  const distFromCenter = Math.hypot(nx, nz);
  const maxPlayable = ARENA_MAX_RADIUS - actorRadius;
  if (distFromCenter > maxPlayable) {
    nx = (nx / distFromCenter) * maxPlayable;
    nz = (nz / distFromCenter) * maxPlayable;
  }

  return { x: nx, z: nz };
}

export interface CombatantSummary {
  id: string;
  name: string;
  isPlayer: boolean;
  alive: boolean;
  hp: number;
  eliminations: number;
}

export interface BattleRoyaleStatus {
  aliveCount: number;
  totalCount: number;
  winnerId: string | null;
  playerAlive: boolean;
  playerPlacement: number;
  isFinalDuel: boolean;
}

export function evaluateBattleRoyaleState(
  combatants: CombatantSummary[],
  playerEliminationOrder?: number,
): BattleRoyaleStatus {
  const totalCount = combatants.length;
  const aliveList = combatants.filter((c) => c.alive);
  const aliveCount = aliveList.length;
  const player = combatants.find((c) => c.isPlayer);
  const playerAlive = Boolean(player?.alive);

  const winnerId = aliveCount === 1 ? aliveList[0].id : null;
  const playerPlacement = playerAlive
    ? 1
    : playerEliminationOrder ?? Math.max(2, aliveCount + 1);

  return {
    aliveCount,
    totalCount,
    winnerId,
    playerAlive,
    playerPlacement,
    isFinalDuel: aliveCount === 2 && playerAlive,
  };
}

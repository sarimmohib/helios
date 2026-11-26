import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SPORT_RADAR_PROFILES } from '../data/sportsContent';
import { usePointerReactive } from '../hooks/usePointerReactive';
import {
  RADAR_MAX_LEVEL,
  computeAxisLabelPosition,
  computeRadarPolygonPoints,
  computeRingPolygonPoints,
  getAxisAngle,
  polarToCartesian,
} from '../utils/sportsRadar';
import { ReactiveCard } from './ReactiveCard';

type RadarLayerMode = 'both' | 'skill' | 'attraction';

const SVG_SIZE = 440;
const CENTER = SVG_SIZE / 2;
const MAX_RADIUS = 148;
const LABEL_RADIUS = 178;
const RING_LEVELS = [1, 2, 3, 4, 5];

export function SkillRadarSection() {
  const [selectedSportId, setSelectedSportId] = useState<string>(
    SPORT_RADAR_PROFILES[0].id
  );
  const [layerMode, setLayerMode] = useState<RadarLayerMode>('both');
  const prefersReducedMotion = useReducedMotion();

  const sectionPointer = usePointerReactive({
    shift: 12,
    tilt: 0,
    invert: true,
    glowColor: 'rgba(200, 75, 36, 0.08)',
  });

  const radarStagePointer = usePointerReactive({
    shift: 6,
    tilt: 2.2,
    glowColor: 'rgba(230, 240, 42, 0.14)',
  });

  const selectedSport =
    SPORT_RADAR_PROFILES.find((s) => s.id === selectedSportId) ??
    SPORT_RADAR_PROFILES[0];

  const skillValues = SPORT_RADAR_PROFILES.map((s) => s.skillLevel);
  const attractionValues = SPORT_RADAR_PROFILES.map((s) => s.attractionLevel);

  const skillPolygon = computeRadarPolygonPoints(
    skillValues,
    RADAR_MAX_LEVEL,
    CENTER,
    CENTER,
    MAX_RADIUS
  );
  const attractionPolygon = computeRadarPolygonPoints(
    attractionValues,
    RADAR_MAX_LEVEL,
    CENTER,
    CENTER,
    MAX_RADIUS
  );

  const showSkill = layerMode === 'both' || layerMode === 'skill';
  const showAttraction = layerMode === 'both' || layerMode === 'attraction';

  return (
    <section
      id="radar"
      ref={sectionPointer.ref}
      {...sectionPointer.handlers}
      aria-label="Multi-Sport Skill and Attraction Radar"
      className="relative overflow-hidden border-t border-white/10 bg-[#141518] py-16 text-white sm:py-20 lg:py-24"
    >
      {/* Matching diagonal clay & court-chalk kinetic backdrop */}
      <motion.div
        aria-hidden="true"
        style={
          prefersReducedMotion
            ? undefined
            : {
                x: sectionPointer.motionValues.x,
                y: sectionPointer.motionValues.y,
              }
        }
        className="pointer-events-none absolute inset-0 overflow-hidden will-change-transform"
      >
        <div
          className="absolute -right-24 top-16 h-28 w-[140%] -rotate-12 opacity-15"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #C84B24 50%, transparent 100%)',
          }}
        />
        <div className="absolute -left-20 bottom-16 h-16 w-[120%] -rotate-12 bg-white/[0.03]" />
      </motion.div>

      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Section Header + Layer Filter Controls */}
        <div className="flex flex-col gap-6 border-b border-white/12 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E6F02A] sm:text-sm">
              02. Multi-Sport Profile
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Skill &amp; Attraction Radar
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-white/75 sm:text-base">
              Tennis sits at full level on red clay, cricket at level 4, table
              tennis at level 3, badminton and other court games at average, and
              football at a casual entry level.
            </p>
          </div>

          <div
            role="group"
            aria-label="Radar chart layer toggle"
            className="inline-flex items-center gap-1 self-start rounded-full border border-white/15 bg-white/[0.05] p-1 backdrop-blur-md"
          >
            {(
              [
                { id: 'both', label: 'Both Layers' },
                { id: 'skill', label: 'Skill Level' },
                { id: 'attraction', label: 'Attraction' },
              ] as const
            ).map((option) => {
              const active = layerMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setLayerMode(option.id)}
                  aria-pressed={active}
                  className={`min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A] ${
                    active
                      ? 'bg-[#E6F02A] text-[#141518]'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Balanced 2-Column Interactive Radar & Active Sport Detail */}
        <div className="mt-8 grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left Card: Interactive SVG Radar Chart */}
          <motion.div
            ref={radarStagePointer.ref}
            {...radarStagePointer.handlers}
            data-testid="radar-reactive-card"
            style={
              prefersReducedMotion
                ? undefined
                : {
                    x: radarStagePointer.motionValues.x,
                    y: radarStagePointer.motionValues.y,
                    rotateX: radarStagePointer.motionValues.rotateX,
                    rotateY: radarStagePointer.motionValues.rotateY,
                    transformPerspective: 1000,
                  }
            }
            className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04] p-5 backdrop-blur-md sm:p-6 lg:col-span-6 will-change-transform"
          >
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                style={{
                  background: radarStagePointer.spotlightBackground,
                  opacity: radarStagePointer.motionValues.glowOpacity,
                }}
                className="pointer-events-none absolute inset-0 z-0"
              />
            )}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-5 text-xs font-medium text-white/85">
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-sm bg-[#E6F02A]"
                  />
                  <span>Skill Level (0–5)</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-3 w-3 rounded-sm border-2 border-[#E86A3E] bg-[#E86A3E]/25"
                  />
                  <span>Attraction Level (0–5)</span>
                </span>
              </div>
              <span className="font-mono text-xs text-white/55 tabular-nums">
                Scale 1–5
              </span>
            </div>

            <div className="relative z-10 my-2 flex items-center justify-center">
              <svg
                viewBox={`0 0 ${SVG_SIZE} ${SVG_SIZE}`}
                className="h-auto w-full max-w-[390px] overflow-visible select-none"
                role="img"
                aria-label="Interactive multi-sport skill and attraction radar chart"
                data-testid="sports-radar-svg"
              >
                {/* Concentric Hexagon Rings */}
                {RING_LEVELS.map((level) => (
                  <polygon
                    key={level}
                    points={computeRingPolygonPoints(
                      level,
                      RADAR_MAX_LEVEL,
                      SPORT_RADAR_PROFILES.length,
                      CENTER,
                      CENTER,
                      MAX_RADIUS
                    )}
                    fill={
                      level % 2 === 0 ? 'rgba(255, 255, 255, 0.025)' : 'none'
                    }
                    stroke="rgba(255, 255, 255, 0.14)"
                    strokeWidth={level === 5 ? 1.5 : 1}
                  />
                ))}

                {/* Radial Spokes */}
                {SPORT_RADAR_PROFILES.map((sport, index) => {
                  const angle = getAxisAngle(
                    index,
                    SPORT_RADAR_PROFILES.length
                  );
                  const outer = polarToCartesian(
                    CENTER,
                    CENTER,
                    MAX_RADIUS,
                    angle
                  );
                  const isSelected = sport.id === selectedSport.id;
                  return (
                    <line
                      key={sport.id}
                      x1={CENTER}
                      y1={CENTER}
                      x2={outer.x}
                      y2={outer.y}
                      stroke={
                        isSelected ? '#E6F02A' : 'rgba(255, 255, 255, 0.14)'
                      }
                      strokeWidth={isSelected ? 1.5 : 1}
                      strokeDasharray={isSelected ? undefined : '3 3'}
                    />
                  );
                })}

                {/* Ring Level Numerals along top vertical axis */}
                {RING_LEVELS.map((level) => {
                  const pos = polarToCartesian(
                    CENTER,
                    CENTER,
                    (MAX_RADIUS * level) / RADAR_MAX_LEVEL,
                    -Math.PI / 2
                  );
                  return (
                    <text
                      key={level}
                      x={pos.x + 6}
                      y={pos.y + 3}
                      fontSize="10"
                      fontFamily="JetBrains Mono, monospace"
                      fill="rgba(255, 255, 255, 0.52)"
                    >
                      {level}
                    </text>
                  );
                })}

                {/* Attraction Polygon */}
                {showAttraction && (
                  <motion.polygon
                    points={attractionPolygon.pointsString}
                    fill="#E86A3E"
                    fillOpacity={layerMode === 'attraction' ? 0.28 : 0.16}
                    stroke="#E86A3E"
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: `${CENTER}px ${CENTER}px` }}
                  />
                )}

                {/* Skill Polygon */}
                {showSkill && (
                  <motion.polygon
                    points={skillPolygon.pointsString}
                    fill="#E6F02A"
                    fillOpacity={layerMode === 'skill' ? 0.26 : 0.2}
                    stroke="#E6F02A"
                    strokeWidth={2.5}
                    initial={
                      prefersReducedMotion ? false : { opacity: 0, scale: 0.9 }
                    }
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    style={{ transformOrigin: `${CENTER}px ${CENTER}px` }}
                  />
                )}

                {/* Interactive Vertex Nodes & Axis Labels */}
                {SPORT_RADAR_PROFILES.map((sport, index) => {
                  const skillPt = skillPolygon.points[index];
                  const attrPt = attractionPolygon.points[index];
                  const labelPos = computeAxisLabelPosition(
                    index,
                    SPORT_RADAR_PROFILES.length,
                    CENTER,
                    CENTER,
                    LABEL_RADIUS
                  );
                  const isSelected = sport.id === selectedSport.id;

                  return (
                    <g
                      key={sport.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedSportId(sport.id)}
                    >
                      {showAttraction && attrPt && (
                        <circle
                          cx={attrPt.x}
                          cy={attrPt.y}
                          r={isSelected ? 5.5 : 4}
                          fill="#141518"
                          stroke="#E86A3E"
                          strokeWidth={2}
                        />
                      )}

                      {showSkill && skillPt && (
                        <>
                          <circle
                            cx={skillPt.x}
                            cy={skillPt.y}
                            r={16}
                            fill="transparent"
                          />
                          <motion.circle
                            cx={skillPt.x}
                            cy={skillPt.y}
                            r={isSelected ? 7 : 4.5}
                            fill={isSelected ? '#FFFFFF' : '#E6F02A'}
                            stroke="#141518"
                            strokeWidth={2}
                            whileHover={
                              prefersReducedMotion ? undefined : { scale: 1.35 }
                            }
                            transition={{ duration: 0.16 }}
                          />
                        </>
                      )}

                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        textAnchor={labelPos.textAnchor}
                        dominantBaseline={labelPos.dominantBaseline}
                        fontSize="12.5"
                        fontWeight={isSelected ? '700' : '600'}
                        fill={
                          isSelected ? '#E6F02A' : 'rgba(255, 255, 255, 0.85)'
                        }
                      >
                        {sport.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Accessible Sport Selector Buttons synced with Radar */}
            <div className="relative z-10 flex flex-wrap gap-1.5 border-t border-white/12 pt-4">
              {SPORT_RADAR_PROFILES.map((sport) => {
                const isSelected = sport.id === selectedSport.id;
                return (
                  <button
                    key={sport.id}
                    type="button"
                    onClick={() => setSelectedSportId(sport.id)}
                    aria-pressed={isSelected}
                    className={`min-h-[40px] rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A] ${
                      isSelected
                        ? 'bg-[#E6F02A] text-[#141518]'
                        : 'border border-white/15 bg-white/[0.04] text-white/80 hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    {sport.shortLabel}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Right Card: Active Sport Breakdown (Balanced Height with Radar Card) */}
          <ReactiveCard
            shift={5}
            tilt={1.8}
            glowColor="rgba(230, 240, 42, 0.14)"
            className="rounded-2xl border border-white/12 bg-white/[0.04] p-5 backdrop-blur-md sm:p-7 lg:col-span-6"
          >
            <motion.div
              key={selectedSport.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: 18, filter: 'blur(6px)' }
              }
              animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="flex h-full flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/12 pb-4">
                  <div>
                    <p className="text-xs font-medium text-[#E6F02A]">
                      {selectedSport.tierLabel} · {selectedSport.gearOrFocus}
                    </p>
                    <h3 className="mt-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
                      {selectedSport.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-5 text-right">
                    <div>
                      <div className="text-xs text-white/60">Skill</div>
                      <div className="font-mono text-2xl font-bold text-[#E6F02A] tabular-nums">
                        {selectedSport.skillLevel.toFixed(1)}
                        <span className="text-xs font-normal text-white/45">
                          /5
                        </span>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-white/60">Attraction</div>
                      <div className="font-mono text-2xl font-bold text-[#F28C66] tabular-nums">
                        {selectedSport.attractionLevel.toFixed(1)}
                        <span className="text-xs font-normal text-white/45">
                          /5
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-white/80 sm:text-base">
                  {selectedSport.summary}
                </p>

                {/* Sub-Skill Bars */}
                <div className="mt-6 space-y-4">
                  {selectedSport.subSkills.map((sub) => (
                    <div key={sub.name}>
                      <div className="flex items-center justify-between text-xs font-medium sm:text-sm">
                        <span className="text-white/90">{sub.name}</span>
                        <span className="font-mono text-white/70 tabular-nums">
                          {sub.score}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                        <motion.div
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: sub.score / 100 }}
                          transition={{
                            duration: 0.4,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          style={{ transformOrigin: 'left' }}
                          className="h-full w-full rounded-full bg-gradient-to-r from-[#C84B24] to-[#E6F02A]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between gap-4 border-t border-white/12 pt-4 text-xs text-white/60">
                <span>Click any vertex or sport button to compare metrics</span>
                <span className="font-mono font-medium text-[#E6F02A] tabular-nums">
                  {selectedSport.tierLabel}
                </span>
              </div>
            </motion.div>
          </ReactiveCard>
        </div>

        {/* Full-Width 6-Sport Matrix Strip below the 2-Column Split */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SPORT_RADAR_PROFILES.map((sport) => {
            const isSelected = sport.id === selectedSport.id;
            return (
              <motion.button
                key={sport.id}
                type="button"
                onClick={() => setSelectedSportId(sport.id)}
                whileHover={
                  prefersReducedMotion ? undefined : { y: -3, scale: 1.01 }
                }
                whileTap={prefersReducedMotion ? undefined : { scale: 0.99 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className={`flex min-h-[64px] items-center justify-between gap-4 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A] ${
                  isSelected
                    ? 'border-[#E6F02A]/70 bg-[#E6F02A]/[0.08]'
                    : 'border-white/12 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                }`}
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-white">
                    {sport.name}
                  </div>
                  <div className="text-xs text-white/60">{sport.tierLabel}</div>
                </div>

                <div className="flex shrink-0 flex-col items-end font-mono text-xs tabular-nums">
                  <span className="font-semibold text-[#E6F02A]">
                    Skill {sport.skillLevel.toFixed(1)}
                  </span>
                  <span className="font-medium text-[#F28C66]">
                    Draw {sport.attractionLevel.toFixed(1)}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

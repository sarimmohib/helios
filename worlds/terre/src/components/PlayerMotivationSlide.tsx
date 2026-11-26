import { useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, Pause, Play } from 'lucide-react';
import { MOTIVATION_ATHLETES } from '../data/sportsContent';
import { usePointerReactive } from '../hooks/usePointerReactive';
import { computeSwipeDirection } from '../utils/pointerMotion';
import { stepSlideIndex } from '../utils/sportsRadar';
import { ReactiveCard } from './ReactiveCard';

export function PlayerMotivationSlide() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [autoPlay, setAutoPlay] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const sectionPointer = usePointerReactive({
    shift: 14,
    tilt: 0,
    invert: true,
    glowColor: 'rgba(230, 240, 42, 0.08)',
  });

  const portraitPointer = usePointerReactive({
    shift: 9,
    tilt: 3.5,
    glowColor: 'rgba(230, 240, 42, 0.16)',
  });

  const currentAthlete =
    MOTIVATION_ATHLETES[activeIndex] ?? MOTIVATION_ATHLETES[0];

  const handleStep = (delta: 1 | -1) => {
    setDirection(delta);
    setActiveIndex((prev) =>
      stepSlideIndex(prev, MOTIVATION_ATHLETES.length, delta)
    );
  };

  const handleSelectAthlete = (index: number) => {
    if (index === activeIndex) {
      return;
    }
    setDirection(index > activeIndex ? 1 : -1);
    setActiveIndex(index);
  };

  useEffect(() => {
    MOTIVATION_ATHLETES.forEach((athlete) => {
      const img = new Image();
      img.src = athlete.image;
    });
  }, []);

  useEffect(() => {
    if (!autoPlay) {
      return;
    }
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIndex((prev) =>
        stepSlideIndex(prev, MOTIVATION_ATHLETES.length, 1)
      );
    }, 5200);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const handlePortraitPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
    portraitPointer.handlers.onPointerDown(e);
  };

  const handlePortraitPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    portraitPointer.handlers.onPointerUp(e);
    if (!swipeStartRef.current) {
      return;
    }
    const dx = e.clientX - swipeStartRef.current.x;
    const dy = e.clientY - swipeStartRef.current.y;
    swipeStartRef.current = null;
    const swipeDir = computeSwipeDirection(dx, dy);
    if (swipeDir !== 0) {
      handleStep(swipeDir);
    }
  };

  return (
    <section
      id="mentality"
      ref={sectionPointer.ref}
      {...sectionPointer.handlers}
      aria-label="Athlete Motivation Showcase"
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          handleStep(-1);
        } else if (e.key === 'ArrowRight') {
          handleStep(1);
        }
      }}
      className="relative overflow-hidden bg-[#111214] py-16 text-white sm:py-20 lg:py-24"
    >
      {/* Angled kinetic stripes that subtly react to cursor/touch */}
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
          className="absolute -left-24 top-12 h-28 w-[140%] -rotate-12 opacity-15"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${currentAthlete.accentColor} 50%, transparent 100%)`,
          }}
        />
        <div className="absolute -right-20 bottom-10 h-16 w-[120%] -rotate-12 bg-white/[0.04]" />
      </motion.div>

      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Header & Athlete Selector Strip */}
        <div className="flex flex-col gap-6 border-b border-white/12 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E6F02A] sm:text-sm">
              01. Mentality &amp; Role Models
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Athletes Who Define the Standard
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {MOTIVATION_ATHLETES.map((athlete, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={athlete.id}
                  type="button"
                  onClick={() => handleSelectAthlete(idx)}
                  aria-pressed={isSelected}
                  className={`min-h-[40px] rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A] ${
                    isSelected
                      ? 'bg-[#E6F02A] text-[#141518]'
                      : 'border border-white/15 bg-white/5 text-white/80 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  {athlete.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Interactive Motion-Blur Athlete Slide */}
        <div className="mt-8 grid grid-cols-1 items-center gap-8 lg:mt-12 lg:grid-cols-12 lg:gap-12">
          {/* Portrait Stage with Directional Motion Blur + Cursor/Touch Tilt & Swipe */}
          <div className="lg:col-span-5">
            <motion.div
              ref={portraitPointer.ref}
              onPointerMove={portraitPointer.handlers.onPointerMove}
              onPointerLeave={portraitPointer.handlers.onPointerLeave}
              onPointerCancel={portraitPointer.handlers.onPointerCancel}
              onPointerDown={handlePortraitPointerDown}
              onPointerUp={handlePortraitPointerUp}
              data-testid="athlete-portrait-stage"
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      x: portraitPointer.motionValues.x,
                      y: portraitPointer.motionValues.y,
                      rotateX: portraitPointer.motionValues.rotateX,
                      rotateY: portraitPointer.motionValues.rotateY,
                      transformPerspective: 950,
                    }
              }
              className="relative aspect-[3/4] w-full max-w-[440px] mx-auto overflow-hidden rounded-2xl border border-white/15 bg-[#1B1D21] touch-pan-y will-change-transform"
            >
              {/* Subtle kinetic speed streaks behind portrait */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-black/45 to-transparent z-10"
              />

              {!prefersReducedMotion && (
                <motion.div
                  aria-hidden="true"
                  style={{
                    background: portraitPointer.spotlightBackground,
                    opacity: portraitPointer.motionValues.glowOpacity,
                  }}
                  className="pointer-events-none absolute inset-0 z-20"
                />
              )}

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={currentAthlete.id}
                  initial={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          x: direction * 76,
                          scale: 1.04,
                          filter: 'blur(14px)',
                        }
                  }
                  animate={{
                    opacity: 1,
                    x: 0,
                    scale: 1,
                    filter: 'blur(0px)',
                  }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          x: direction * -76,
                          scale: 0.97,
                          filter: 'blur(14px)',
                        }
                  }
                  transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                  className="relative h-full w-full"
                >
                  {!failedImages[currentAthlete.id] ? (
                    <img
                      src={currentAthlete.image}
                      alt={currentAthlete.imageAlt}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [currentAthlete.id]: true,
                        }))
                      }
                      className="h-full w-full object-cover object-top select-none pointer-events-none"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center bg-[#1D2026] p-6 text-center">
                      <span className="font-display text-6xl font-bold text-white/25 tabular-nums">
                        {currentAthlete.numberLabel}
                      </span>
                      <span className="mt-2 font-display text-2xl font-bold text-white">
                        {currentAthlete.name}
                      </span>
                    </div>
                  )}

                  <div
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
                  />
                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                    <span className="text-xs font-medium text-white/85">
                      {currentAthlete.sport}
                    </span>
                    <span className="font-display text-3xl font-bold leading-none text-white/90 tabular-nums">
                      {currentAthlete.numberLabel}
                    </span>
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </div>

          {/* Athlete Editorial Breakdown & Controls */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={currentAthlete.id}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        x: direction * 40,
                        filter: 'blur(8px)',
                      }
                }
                animate={{
                  opacity: 1,
                  x: 0,
                  filter: 'blur(0px)',
                }}
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : {
                        opacity: 0,
                        x: direction * -40,
                        filter: 'blur(8px)',
                      }
                }
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="flex items-center gap-3 text-xs font-medium text-white/70">
                  <span className="font-mono tabular-nums text-[#E6F02A]">
                    {String(activeIndex + 1).padStart(2, '0')} /{' '}
                    {String(MOTIVATION_ATHLETES.length).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{currentAthlete.sport}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentAthlete.pillar}</span>
                </div>

                <h3 className="mt-3 font-display text-4xl font-bold tracking-tight text-white sm:text-6xl">
                  {currentAthlete.name}
                </h3>

                <ReactiveCard
                  shift={4}
                  tilt={1.6}
                  glowColor="rgba(230, 240, 42, 0.12)"
                  className="mt-5 rounded-2xl border border-white/12 bg-white/[0.04] p-5 sm:p-6"
                >
                  <blockquote>
                    <p className="text-lg font-medium leading-relaxed text-white sm:text-xl">
                      “{currentAthlete.quote}”
                    </p>
                  </blockquote>
                </ReactiveCard>

                <p className="mt-5 max-w-2xl text-sm leading-relaxed text-white/80 sm:text-base">
                  {currentAthlete.takeaway}
                </p>

                {/* 3-Column Reactive Quantitative Highlights */}
                <dl className="mt-7 grid grid-cols-1 gap-4 border-t border-white/12 pt-6 sm:grid-cols-3">
                  {currentAthlete.highlights.map((stat) => (
                    <ReactiveCard
                      key={stat.label}
                      shift={4}
                      tilt={2}
                      glowColor="rgba(230, 240, 42, 0.14)"
                      className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3"
                    >
                      <dt className="text-xs text-white/65">{stat.label}</dt>
                      <dd className="mt-1 font-display text-2xl font-bold tracking-tight text-white tabular-nums">
                        {stat.value}
                      </dd>
                    </ReactiveCard>
                  ))}
                </dl>
              </motion.div>
            </AnimatePresence>

            {/* Slide Controls */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  aria-label="Previous athlete"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/5 text-white transition-transform duration-150 hover:scale-105 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  aria-label="Next athlete"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-[#141518] whitespace-nowrap transition-transform duration-150 hover:scale-[1.03] hover:bg-[#E6F02A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
                >
                  <span>Next Athlete</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setAutoPlay((prev) => !prev)}
                aria-pressed={autoPlay}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/85 whitespace-nowrap transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
              >
                {autoPlay ? (
                  <>
                    <Pause className="h-3.5 w-3.5 text-[#E6F02A]" />
                    <span>Pause Slide</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 text-[#E6F02A]" />
                    <span>Auto Slide</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

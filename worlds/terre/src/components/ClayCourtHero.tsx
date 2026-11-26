import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowDownRight, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  BABOLAT_SETUP,
  HERO_CLAY_IMAGE,
  MOTIVATIONAL_QUOTES,
} from '../data/sportsContent';
import { usePointerReactive } from '../hooks/usePointerReactive';
import { stepSlideIndex } from '../utils/sportsRadar';
import { Navbar } from './Navbar';
import { ReactiveCard } from './ReactiveCard';

interface ClayCourtHeroProps {
  activeQuoteIndex: number;
  onSelectQuoteIndex: (index: number) => void;
  onNavigateSection: (sectionId: string) => void;
}

export function ClayCourtHero({
  activeQuoteIndex,
  onSelectQuoteIndex,
  onNavigateSection,
}: ClayCourtHeroProps) {
  const [imageError, setImageError] = useState(false);
  const [quoteDirection, setQuoteDirection] = useState<1 | -1>(1);
  const prefersReducedMotion = useReducedMotion();
  const heroPointer = usePointerReactive({
    shift: 16,
    tilt: 0,
    invert: true,
    glowColor: 'rgba(230, 240, 42, 0.12)',
  });

  const currentQuote =
    MOTIVATIONAL_QUOTES[activeQuoteIndex] ?? MOTIVATIONAL_QUOTES[0];

  const handleCycleQuote = (delta: 1 | -1) => {
    setQuoteDirection(delta);
    onSelectQuoteIndex(
      stepSlideIndex(activeQuoteIndex, MOTIVATIONAL_QUOTES.length, delta)
    );
  };

  return (
    <section
      id="court"
      className="px-3 pt-3 pb-8 sm:px-6 sm:pt-5 lg:px-8"
      aria-label="Clay Court Tennis Showcase"
    >
      <div
        ref={heroPointer.ref}
        {...heroPointer.handlers}
        data-testid="hero-reactive-frame"
        className="relative mx-auto max-w-[1380px] overflow-hidden rounded-[28px] bg-[#1A1310] shadow-xl ring-1 ring-black/10"
      >
        {/* Background Clay Court Match Image with subtle kinetic motion blur + cursor/touch parallax */}
        <div className="absolute inset-0 overflow-hidden">
          {!imageError ? (
            <motion.img
              src={HERO_CLAY_IMAGE}
              alt="Tennis player hitting a topspin forehand with a Babolat Pure Aero racquet on a sun-drenched red clay court"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              initial={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { scale: 1.09, filter: 'blur(8px)', opacity: 0.7 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : { scale: 1.05, filter: 'blur(0px)', opacity: 1 }
              }
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      x: heroPointer.motionValues.x,
                      y: heroPointer.motionValues.y,
                    }
              }
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className="h-full w-full object-cover object-center will-change-transform"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#8F3519] via-[#59200E] to-[#141518] p-8 text-white/80">
              <span className="font-display text-2xl tracking-wide">
                Red Clay Match · Babolat Pure Aero
              </span>
            </div>
          )}

          {/* Subtle pointer-following court light */}
          {!prefersReducedMotion && (
            <motion.div
              aria-hidden="true"
              style={{
                background: heroPointer.spotlightBackground,
                opacity: heroPointer.motionValues.glowOpacity,
              }}
              className="pointer-events-none absolute inset-0 z-[1]"
            />
          )}

          {/* Measured directional scrim for reliable >= 4.5:1 text contrast */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-black/82 via-black/48 to-black/25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/45"
          />
        </div>

        {/* Hero Foreground Content */}
        <div className="relative z-10 flex min-h-[600px] flex-col justify-between p-4 sm:p-7 lg:min-h-[700px] lg:p-10">
          <Navbar onNavigateSection={onNavigateSection} />

          <div className="mt-6 grid grid-cols-1 items-end gap-6 sm:mt-10 sm:gap-8 lg:mt-14 lg:grid-cols-12">
            {/* Left Column: Primary Statement & Motivational Quote Spotlight */}
            <div className="lg:col-span-7">
              <p className="text-xs font-medium tracking-wide text-[#E6F02A] sm:text-sm">
                Red Clay Championship Court · Babolat Pure Aero &amp; RPM Blast
              </p>

              <h1
                className="mt-3 max-w-2xl font-display font-bold tracking-tight text-white leading-[0.96]"
                style={{
                  fontSize: 'clamp(2.65rem, 5.2vw, 4.85rem)',
                  textWrap: 'balance',
                }}
              >
                Built on Red Clay,{' '}
                <span className="italic font-semibold text-[#F6D3C5]">
                  Driven by Relentless Grit
                </span>
              </h1>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
                Where crushed brick slows the ball down and tests every ounce of
                footwork, racquet head speed, and composure.
              </p>

              {/* Interactive Motivational Quote Spotlight */}
              <ReactiveCard
                shift={5}
                tilt={2}
                glowColor="rgba(230, 240, 42, 0.14)"
                className="mt-6 max-w-xl rounded-2xl border border-white/15 bg-black/45 p-4 backdrop-blur-md sm:p-5"
              >
                <div aria-live="polite">
                <div className="flex items-center justify-between gap-4 border-b border-white/12 pb-2.5">
                  <span className="text-xs font-medium text-white/75">
                    Court Mindset · Quote{' '}
                    <span className="font-mono tabular-nums text-white">
                      {String(activeQuoteIndex + 1).padStart(2, '0')}/
                      {String(MOTIVATIONAL_QUOTES.length).padStart(2, '0')}
                    </span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCycleQuote(-1)}
                      aria-label="Previous motivational quote"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycleQuote(1)}
                      aria-label="Next motivational quote"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="relative mt-3 min-h-[76px] overflow-hidden">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.blockquote
                      key={currentQuote.id}
                      initial={
                        prefersReducedMotion
                          ? { opacity: 0 }
                          : {
                              opacity: 0,
                              x: quoteDirection * 28,
                              filter: 'blur(6px)',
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
                              x: quoteDirection * -28,
                              filter: 'blur(6px)',
                            }
                      }
                      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                    >
                      <p className="text-sm font-medium leading-relaxed text-white sm:text-base">
                        “{currentQuote.quote}”
                      </p>
                      <footer className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-white/75">
                        <span className="font-semibold text-[#E6F02A]">
                          {currentQuote.author}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{currentQuote.role}</span>
                      </footer>
                    </motion.blockquote>
                  </AnimatePresence>
                </div>
              </div>
              </ReactiveCard>

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigateSection('mentality')}
                  className="inline-flex min-h-[44px] items-center gap-2.5 rounded-full bg-[#E6F02A] px-6 py-2.5 text-sm font-semibold text-[#141518] whitespace-nowrap transition-transform duration-150 hover:bg-[#f1fa4b] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>Meet the Icons</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <a
                  href="#radar"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('radar');
                  }}
                  className="inline-flex min-h-[44px] items-center px-2 text-sm font-medium text-white/90 underline-offset-4 hover:text-white hover:underline whitespace-nowrap"
                >
                  View Multi-Sport Radar
                </a>
              </div>
            </div>

            {/* Right Column: Babolat Clay Court Setup Glass Card (Ref 2 inspired) */}
            <div className="lg:col-span-5 lg:flex lg:justify-end">
              <ReactiveCard
                shift={6}
                tilt={2.5}
                glowColor="rgba(230, 240, 42, 0.16)"
                className="w-full max-w-sm rounded-2xl border border-white/18 bg-black/50 p-5 text-white backdrop-blur-md"
              >
                <div className="flex items-baseline justify-between gap-4 border-b border-white/12 pb-3">
                  <div>
                    <p className="text-xs font-medium text-white/70">
                      Matchday Gear Setup
                    </p>
                    <h2 className="mt-0.5 font-display text-2xl font-bold tracking-tight text-white">
                      {BABOLAT_SETUP.frame}
                    </h2>
                  </div>
                  <span className="font-mono text-xs font-semibold tabular-nums text-[#E6F02A]">
                    CLAY SPEC
                  </span>
                </div>

                <dl className="mt-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-white/70">String Bed</dt>
                    <dd className="font-medium text-white tabular-nums">
                      {BABOLAT_SETUP.strings}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-white/70">Clay Footwear</dt>
                    <dd className="font-medium text-white">
                      {BABOLAT_SETUP.footwear}
                    </dd>
                  </div>
                  {BABOLAT_SETUP.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex items-center justify-between gap-4"
                    >
                      <dt className="text-white/70">{spec.label}</dt>
                      <dd className="font-mono font-medium text-white tabular-nums">
                        {spec.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </ReactiveCard>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

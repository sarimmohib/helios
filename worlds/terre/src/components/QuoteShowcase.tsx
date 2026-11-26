import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { MOTIVATIONAL_QUOTES } from '../data/sportsContent';
import { usePointerReactive } from '../hooks/usePointerReactive';
import { ReactiveCard } from './ReactiveCard';

interface QuoteShowcaseProps {
  activeQuoteIndex: number;
  onSpotlightQuote: (index: number) => void;
}

type QuoteFilter = 'all' | 'tennis' | 'mindset';

export function QuoteShowcase({
  activeQuoteIndex,
  onSpotlightQuote,
}: QuoteShowcaseProps) {
  const [filter, setFilter] = useState<QuoteFilter>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const prefersReducedMotion = useReducedMotion();

  const sectionPointer = usePointerReactive({
    shift: 10,
    tilt: 0,
    invert: true,
    glowColor: 'rgba(230, 240, 42, 0.06)',
  });

  const filteredQuotes = MOTIVATIONAL_QUOTES.map((q, idx) => ({
    ...q,
    originalIndex: idx,
  })).filter((q) => (filter === 'all' ? true : q.category === filter));

  const handleCopy = async (id: string, quote: string, author: string) => {
    try {
      await navigator.clipboard.writeText(`"${quote}" — ${author}`);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    }
  };

  return (
    <section
      id="quotes"
      ref={sectionPointer.ref}
      {...sectionPointer.handlers}
      aria-label="Motivational Quotes Library"
      className="relative overflow-hidden border-t border-white/10 bg-[#111214] py-16 text-white sm:py-20"
    >
      {/* Subtle angled kinetic accent matching athlete motivation slide */}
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
          className="absolute -left-24 bottom-24 h-24 w-[140%] -rotate-12 opacity-12"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #E6F02A 50%, transparent 100%)',
          }}
        />
      </motion.div>

      <div className="relative mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 border-b border-white/12 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#E6F02A] sm:text-sm">
              03. Daily Mindset
            </p>
            <h2
              className="mt-2 font-display text-3xl font-bold tracking-tight text-white sm:text-5xl"
              style={{ textWrap: 'balance' }}
            >
              Quotes for the Long Fifth Set
            </h2>
          </div>

          <div
            role="group"
            aria-label="Filter quotes by category"
            className="inline-flex items-center gap-1 self-start rounded-full border border-white/15 bg-white/[0.05] p-1 backdrop-blur-md"
          >
            {(
              [
                { id: 'all', label: 'All Quotes' },
                { id: 'tennis', label: 'Tennis' },
                { id: 'mindset', label: 'Grit & Training' },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={active}
                  className={`min-h-[40px] rounded-full px-4 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A] ${
                    active
                      ? 'bg-[#E6F02A] text-[#141518]'
                      : 'text-white/75 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {filteredQuotes.map((item) => {
            const isSpotlighted = item.originalIndex === activeQuoteIndex;
            const isCopied = copiedId === item.id;

            return (
              <motion.div
                key={item.id}
                layout={!prefersReducedMotion}
                initial={
                  prefersReducedMotion
                    ? false
                    : { opacity: 0, y: 12, filter: 'blur(4px)' }
                }
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                <ReactiveCard
                  as="article"
                  shift={5}
                  tilt={2.2}
                  glowColor="rgba(230, 240, 42, 0.14)"
                  className={`h-full rounded-2xl border p-6 backdrop-blur-md transition-colors ${
                    isSpotlighted
                      ? 'border-[#E6F02A]/70 bg-[#E6F02A]/[0.07]'
                      : 'border-white/12 bg-white/[0.04]'
                  }`}
                >
                  <div className="flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-white/60">
                        <span className="font-medium text-[#E6F02A]">
                          {item.category === 'tennis'
                            ? 'Tennis Mindset'
                            : 'Training Grit'}
                        </span>
                        <span className="font-mono tabular-nums text-white/55">
                          #{String(item.originalIndex + 1).padStart(2, '0')}
                        </span>
                      </div>

                      <p className="mt-4 text-base font-medium leading-relaxed text-white">
                        “{item.quote}”
                      </p>
                    </div>

                    <div className="mt-6 border-t border-white/12 pt-4">
                      <div className="text-sm font-semibold text-white">
                        {item.author}
                      </div>
                      <div className="text-xs text-white/65">{item.role}</div>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => onSpotlightQuote(item.originalIndex)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-[#E6F02A] hover:text-white whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
                        >
                          <span>
                            {isSpotlighted
                              ? 'Active on Hero'
                              : 'Spotlight on Hero'}
                          </span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleCopy(item.id, item.quote, item.author)
                          }
                          aria-label={`Copy quote by ${item.author}`}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 text-xs font-medium text-white/90 hover:bg-white/15 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
                        >
                          {isCopied ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-[#E6F02A]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </ReactiveCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

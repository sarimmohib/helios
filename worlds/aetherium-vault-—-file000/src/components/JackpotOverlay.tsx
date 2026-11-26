import { Award, RotateCcw, Compass } from 'lucide-react';
import type { JackpotMetrics } from '../game/progression';

interface JackpotOverlayProps {
  metrics: JackpotMetrics;
  onExploreChambers: () => void;
  onPlayAgain: () => void;
}

export function JackpotOverlay({
  metrics,
  onExploreChambers,
  onPlayAgain,
}: JackpotOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Top celebratory banner leaving center 3D unfolding tesseract & shard fountain unobstructed */}
      <div className="flex flex-col items-center text-center gap-2 pt-2">
        <span className="font-mono-tabular text-xs tracking-[0.26em] text-amber-300 uppercase">
          FILE000 Master Key Verified · All 4 Ore Vaults Harmonized
        </span>
        <h1
          data-testid="jackpot-headline"
          className="font-display text-5xl md:text-7xl font-bold tracking-[0.14em] jackpot-title-gradient drop-shadow-[0_6px_28px_rgba(245,158,11,0.45)]"
        >
          JACKPOT
        </h1>
      </div>

      {/* Bottom Mastery Telemetry & Actions */}
      <div className="flex flex-col items-center pb-2">
        <div className="pointer-events-auto w-full max-w-2xl rounded-xl bg-[#090d16]/90 border border-amber-400/35 shadow-2xl p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <Award className="w-5 h-5 text-amber-400" />
              <span className="font-display text-base font-bold text-slate-50">
                Aetherium Core Breached
              </span>
            </div>
            <span className="font-mono-tabular text-xs text-amber-300">
              {metrics.precisionRating}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-lg bg-white/[0.04] border border-white/10 px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Clear Time
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-50 mt-0.5">
                {metrics.clearTimeSeconds}s
              </div>
            </div>

            <div className="rounded-lg bg-white/[0.04] border border-white/10 px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Seals Broken
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-50 mt-0.5">
                {metrics.labsCleared}/5
              </div>
            </div>

            <div className="rounded-lg bg-white/[0.04] border border-white/10 px-4 py-3">
              <div className="text-[11px] uppercase tracking-wider text-slate-400">
                Total Attempts
              </div>
              <div className="font-mono-tabular text-2xl font-bold text-slate-50 mt-0.5">
                {metrics.totalAttempts}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onExploreChambers();
              }}
              className="px-5 py-2.5 rounded-lg bg-white/10 hover:bg-white/16 border border-white/15 text-slate-100 font-display font-semibold text-xs tracking-wider uppercase flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Compass className="w-4 h-4" />
              <span>Explore Chambers</span>
            </button>

            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onPlayAgain();
              }}
              className="px-6 py-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-display font-bold text-xs tracking-wider uppercase flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

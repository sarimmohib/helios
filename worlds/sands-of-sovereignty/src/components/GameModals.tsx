import React from 'react';
import { CHAMPIONS } from '../game/rules';
import { HudSnapshot } from '../three/ArenaEngine';

interface GameModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  hud,
  onResume,
  onRestart,
  onTitle,
}) => {
  if (hud.mode === 'paused') {
    return (
      <div className="fixed inset-0 z-30 bg-black/65 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game Paused"
          className="w-full max-w-sm rounded-xl bg-[#14100b] border border-amber-500/45 p-6 text-center shadow-2xl"
        >
          <h2 className="font-display text-2xl font-bold text-amber-200 tracking-wide">
            Match Paused
          </h2>
          <p className="mt-1 text-sm text-stone-300">
            {hud.aliveCount} warriors remain in the desert arena.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#120d07] font-semibold text-sm cursor-pointer"
            >
              Resume Battle
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 rounded-md bg-[#221b13] hover:bg-[#2f251a] border border-amber-500/30 text-amber-100 font-medium text-sm cursor-pointer"
            >
              Restart Match
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2.5 rounded-md bg-transparent hover:bg-white/5 text-stone-300 text-sm cursor-pointer"
            >
              Change Champion
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.mode === 'gameover') {
    const isVictory = hud.playerPlacement === 1;
    const spec = CHAMPIONS[hud.selectedChampion];

    return (
      <div className="fixed inset-0 z-30 bg-black/60 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isVictory ? 'Championship Crown Victory' : 'Arena Defeat'}
          className="w-full max-w-md rounded-xl bg-[#14100b] border border-amber-500/50 p-6 text-center shadow-2xl"
        >
          <div className="mx-auto w-12 h-12 rounded-full bg-amber-500/15 border border-amber-400/50 flex items-center justify-center mb-3">
            <svg viewBox="0 0 24 24" className="w-6 h-6 text-amber-400" fill="currentColor">
              <path d="M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z" />
            </svg>
          </div>

          <h2 className="font-display text-2xl font-extrabold text-amber-200 tracking-wide">
            {isVictory ? 'Championship Crown Claimed' : 'Fallen in the Sands'}
          </h2>
          <p className="mt-1 text-sm text-stone-300">
            {isVictory
              ? `${spec.name} stands last above the Modern Pyramids.`
              : `Finished #${hud.playerPlacement} of ${hud.totalCount} · Crown won by ${hud.winnerName || 'Rival Champion'}.`}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-lg bg-[#1d1710] border border-amber-500/20 p-2.5">
              <div className="text-[10px] tracking-wider text-stone-400">RANK</div>
              <div className="font-mono-num text-lg font-bold text-amber-300">
                #{hud.playerPlacement}
              </div>
            </div>
            <div className="rounded-lg bg-[#1d1710] border border-amber-500/20 p-2.5">
              <div className="text-[10px] tracking-wider text-stone-400">KOs</div>
              <div className="font-mono-num text-lg font-bold text-amber-100">
                {hud.eliminations}
              </div>
            </div>
            <div className="rounded-lg bg-[#1d1710] border border-amber-500/20 p-2.5">
              <div className="text-[10px] tracking-wider text-stone-400">TIME</div>
              <div className="font-mono-num text-lg font-bold text-amber-100">
                {hud.matchTime}s
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 text-[#120d07] font-display font-bold text-sm tracking-wide cursor-pointer"
            >
              Play Again
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="flex-1 py-2.5 rounded-md bg-[#221b13] hover:bg-[#2f251a] border border-amber-500/35 text-amber-100 font-medium text-sm cursor-pointer"
            >
              Choose Champion
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};

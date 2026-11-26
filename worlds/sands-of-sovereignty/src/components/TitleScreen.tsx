import React from 'react';
import { CHAMPIONS, CHAMPION_ORDER, ChampionId } from '../game/rules';

interface TitleScreenProps {
  selectedChampion: ChampionId;
  onSelectChampion: (id: ChampionId) => void;
  onStart: () => void;
}

function FactionEmblem({ id, color }: { id: ChampionId; color: string }) {
  if (id === 'ottoman') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path
          d="M14.5 3.5A8.5 8.5 0 1 0 20.5 18a6.8 6.8 0 1 1-6-14.5Z"
          fill={color}
          stroke="#0e0b08"
          strokeWidth="1.2"
        />
        <polygon points="17,8 18,10.5 20.5,10.5 18.5,12 19.2,14.5 17,13 14.8,14.5 15.5,12 13.5,10.5 16,10.5" fill={color} />
      </svg>
    );
  }
  if (id === 'marvel') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <polygon
          points="12,2 21,7 21,17 12,22 3,17 3,7"
          fill="#0f172a"
          stroke={color}
          strokeWidth="1.8"
        />
        <polygon points="12,6 17,12 12,18 7,12" fill={color} />
      </svg>
    );
  }
  if (id === 'viking') {
    return (
      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
        <path
          d="M12 3v18M6 7l12 10M18 7L6 17"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="12" cy="12" r="2.6" fill="#0e0b08" stroke={color} strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <polygon
        points="12,3 21,19 3,19"
        fill="none"
        stroke={color}
        strokeWidth="2"
      />
      <circle cx="12" cy="13" r="2.8" fill={color} />
    </svg>
  );
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  selectedChampion,
  onSelectChampion,
  onStart,
}) => {
  const active = CHAMPIONS[selectedChampion];

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between px-3 py-3 sm:px-6 sm:py-5 md:px-8 md:py-6">
      {/* Upper Negative-Space Title Lockup */}
      <header className="flex flex-col items-center text-center pt-0.5 sm:pt-1">
        <svg
          viewBox="0 0 520 60"
          className="w-full max-w-[340px] sm:max-w-[490px] h-11 sm:h-14 drop-shadow-[0_4px_14px_rgba(0,0,0,0.85)]"
          aria-label="Sands of Sovereignty"
        >
          <path
            d="M14 26 L30 12 L46 26 L30 40 Z"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <circle cx="30" cy="26" r="4.5" fill="#fbbf24" />
          <path
            d="M474 26 L490 12 L506 26 L490 40 Z"
            fill="none"
            stroke="#f59e0b"
            strokeWidth="2"
          />
          <circle cx="490" cy="26" r="4.5" fill="#fbbf24" />
          <text
            x="260"
            y="31"
            textAnchor="middle"
            fill="#fef3c7"
            stroke="#0e0b08"
            strokeWidth="3.5"
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: '25px',
              letterSpacing: '0.13em',
              paintOrder: 'stroke fill',
            }}
          >
            SANDS OF SOVEREIGNTY
          </text>
          <text
            x="260"
            y="50"
            textAnchor="middle"
            fill="#fbbf24"
            stroke="#0e0b08"
            strokeWidth="2"
            style={{
              fontFamily: 'var(--font-sans)',
              fontWeight: 700,
              fontSize: '10.5px',
              letterSpacing: '0.26em',
              paintOrder: 'stroke fill',
            }}
          >
            LAST STANDING CLAIMS THE CROWN
          </text>
        </svg>
      </header>

      {/* Bottom Compact Champion Selection & Start Dock */}
      <div className="pointer-events-auto mx-auto w-full max-w-5xl flex flex-col gap-2 sm:gap-3">
        <div
          role="radiogroup"
          aria-label="Choose your arena champion"
          className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-2.5"
        >
          {CHAMPION_ORDER.map((id) => {
            const spec = CHAMPIONS[id];
            const isSelected = id === selectedChampion;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={`Select ${spec.name}, ${spec.faction}`}
                onClick={() => onSelectChampion(id)}
                className={`text-left px-2.5 py-2 sm:px-3.5 sm:py-2.5 min-h-[44px] rounded-lg border transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 cursor-pointer ${
                  isSelected
                    ? 'bg-[#1a140d]/95 border-amber-400 -translate-y-0.5 shadow-[0_8px_24px_rgba(0,0,0,0.65)]'
                    : 'bg-[#120e0a]/85 border-amber-500/25 hover:border-amber-400/60'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-display text-xs sm:text-sm font-bold text-amber-50 truncate">
                    {spec.name}
                  </span>
                  <FactionEmblem id={id} color={spec.accentColor} />
                </div>
                <div className="mt-0.5 text-[11px] sm:text-xs text-amber-200/75 truncate">
                  {spec.faction} · {spec.title}
                </div>
                <div className="mt-1 sm:mt-1.5 flex items-center gap-2 sm:gap-3 text-[10px] sm:text-[11px] font-mono-num text-stone-300">
                  <span>HP {spec.maxHp}</span>
                  <span>ATK {spec.attackDamage}</span>
                  <span className="hidden sm:inline">SPD {spec.speed.toFixed(1)}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Champion Special Summary + Enter Arena Primary CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg bg-[#120e0a]/92 border border-amber-500/30">
          <div className="text-[11px] sm:text-sm text-stone-200 text-center sm:text-left line-clamp-2 sm:line-clamp-none">
            <span className="font-semibold text-amber-300">{active.specialName}:</span>{' '}
            <span className="text-stone-300">{active.specialDesc}</span>
          </div>
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-md bg-amber-500 hover:bg-amber-400 active:translate-y-px text-[#120d07] font-display font-bold text-sm tracking-wider whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 transition-colors"
          >
            Enter the Arena
          </button>
        </div>

        <p className="hidden sm:block text-center text-xs text-amber-100/75 hud-text-stroke">
          Cursor Look · Left Click Strike · Right Click / Q Guard · WASD Move · E Special · Space Dash
        </p>
        <p className="sm:hidden mx-auto px-3 py-1 rounded bg-[#120e0a]/80 border border-amber-500/20 text-center text-[11px] text-amber-100/90">
          Swipe Screen Look · Left Pad Move · Right Buttons Combat
        </p>
      </div>
    </div>
  );
};

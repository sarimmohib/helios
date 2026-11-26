import React, { useEffect, useRef, useState } from 'react';
import { CHAMPIONS } from '../game/rules';
import { HudSnapshot } from '../three/ArenaEngine';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRenderMinimap: (ctx: CanvasRenderingContext2D, size: number) => void;
  onTriggerAction: (
    action: 'attack' | 'special' | 'dash' | 'guard-start' | 'guard-end',
  ) => void;
  onTouchMove: (x: number, z: number) => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  onToggleMute,
  onPause,
  onRenderMinimap,
  onTriggerAction,
  onTouchMove,
}) => {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const ghostBarRef = useRef<HTMLDivElement | null>(null);
  const joystickRef = useRef<HTMLDivElement | null>(null);
  const joyTouchIdRef = useRef<number | null>(null);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isTouchLayout, setIsTouchLayout] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 768;
  });

  const spec = CHAMPIONS[hud.selectedChampion];
  const hpPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));

  useEffect(() => {
    const updateLayout = () => {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      setIsTouchLayout(coarse || window.innerWidth < 768);
    };
    const onFirstTouch = () => setIsTouchLayout(true);
    window.addEventListener('resize', updateLayout);
    window.addEventListener('touchstart', onFirstTouch, { passive: true, once: true });
    return () => {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('touchstart', onFirstTouch);
    };
  }, []);

  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      onRenderMinimap(ctx, canvas.width);
    }
  }, [hud, onRenderMinimap]);

  useEffect(() => {
    if (ghostBarRef.current) {
      ghostBarRef.current.style.width = `${hpPct}%`;
    }
  }, [hpPct]);

  useEffect(() => {
    return () => {
      onTouchMove(0, 0);
    };
  }, [onTouchMove]);

  const updateJoystickFromClient = (clientX: number, clientY: number) => {
    const el = joystickRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const kx = dist > 0.01 ? Math.cos(angle) * clampedDist : 0;
    const ky = dist > 0.01 ? Math.sin(angle) * clampedDist : 0;
    setJoyKnob({ x: kx, y: ky });
    onTouchMove(kx / maxRadius, ky / maxRadius);
  };

  const resetJoystick = () => {
    joyTouchIdRef.current = null;
    setJoyKnob({ x: 0, y: 0 });
    onTouchMove(0, 0);
  };

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-2.5 sm:p-4 md:p-5"
    >
      {/* Peripheral Sandstorm Warning Vignette */}
      {hud.inStorm && (
        <div
          className="fixed inset-0 pointer-events-none border-[8px] sm:border-[10px] border-amber-500/45"
          aria-hidden="true"
        />
      )}

      {/* Subtle Center Aim Reticle */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="w-5 h-5 opacity-70">
          <circle cx="12" cy="12" r="2" fill={hud.isGuarding ? '#38bdf8' : '#fef3c7'} />
          <path
            d="M12 2v4M12 18v4M2 12h4M18 12h4"
            stroke={hud.isGuarding ? '#38bdf8' : '#fbbf24'}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Top Perimeter Clusters */}
      <div className="flex items-start justify-between gap-2 sm:gap-4">
        {/* Top-Left: Champion Vitality & Eliminations */}
        <div className="w-[158px] sm:w-64 bg-[#120e0a]/90 border border-amber-500/35 rounded-lg p-2 sm:p-3">
          <div className="flex items-baseline justify-between gap-1">
            <span className="font-display text-[11px] sm:text-sm font-bold text-amber-100 truncate">
              {spec.name}
            </span>
            <span className="font-mono-num text-[10px] sm:text-xs text-amber-300 shrink-0">
              {hud.playerHp}/{hud.playerMaxHp}
            </span>
          </div>

          <div className="mt-1.5 sm:mt-2 relative h-2.5 sm:h-3 w-full rounded bg-stone-900 overflow-hidden border border-stone-700/80">
            <div
              ref={ghostBarRef}
              className="absolute inset-y-0 left-0 bg-amber-200/70 transition-all duration-500 ease-out"
              style={{ width: `${hpPct}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 transition-all duration-100"
              style={{
                width: `${hpPct}%`,
                backgroundColor: hpPct > 35 ? '#f59e0b' : '#ef4444',
              }}
            />
          </div>

          <div className="mt-1.5 sm:mt-2 flex items-center justify-between text-[10px] sm:text-[11px] font-mono-num text-stone-300">
            <span>KOs {hud.eliminations}</span>
            <span className="hidden sm:inline">DMG {hud.damageDealt}</span>
            <span>{hud.matchTime}s</span>
          </div>
        </div>

        {/* Top-Center: Survivors Remaining & Storm Ring */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-2.5 sm:gap-4 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-[#120e0a]/90 border border-amber-500/35">
            <div className="text-center">
              <div className="text-[9px] sm:text-[10px] tracking-widest text-amber-200/70">
                ALIVE
              </div>
              <div className="font-mono-num text-sm sm:text-lg font-bold text-amber-50 leading-tight">
                {hud.aliveCount}
                <span className="text-[10px] sm:text-xs text-stone-400">/{hud.totalCount}</span>
              </div>
            </div>
            <div className="h-6 sm:h-7 w-px bg-amber-500/25" />
            <div className="text-center">
              <div className="text-[9px] sm:text-[10px] tracking-widest text-amber-200/70">
                STORM
              </div>
              <div
                className={`font-mono-num text-sm sm:text-lg font-bold leading-tight ${
                  hud.inStorm ? 'text-red-400' : 'text-amber-300'
                }`}
              >
                {hud.stormRadius}m
              </div>
            </div>
          </div>

          {hud.inStorm && (
            <div className="px-2.5 py-0.5 rounded bg-red-950/90 border border-red-500/60 text-[11px] sm:text-xs font-semibold text-red-200">
              Outside Safe Zone!
            </div>
          )}

          {hud.killFeed.length > 0 && (
            <div className="hidden sm:flex flex-col items-center gap-1">
              {hud.killFeed.slice(0, 2).map((entry) => (
                <div
                  key={entry.id}
                  className="px-2.5 py-0.5 rounded bg-[#120e0a]/82 text-[11px] text-stone-200"
                >
                  <span className="text-amber-300 font-medium">{entry.killer}</span>{' '}
                  eliminated{' '}
                  <span className="text-red-300 font-medium">{entry.victim}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top-Right: Utility Controls + Live Minimap */}
        <div className="flex flex-col items-end gap-2">
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-md bg-[#120e0a]/90 border border-amber-500/35 hover:border-amber-400 flex items-center justify-center text-amber-200 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                {muted ? (
                  <path d="M23 9l-6 6M17 9l6 6" />
                ) : (
                  <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
                )}
              </svg>
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Pause game"
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              className="w-10 h-10 sm:w-9 sm:h-9 rounded-md bg-[#120e0a]/90 border border-amber-500/35 hover:border-amber-400 flex items-center justify-center text-amber-200 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                <rect x="6" y="5" width="4" height="14" rx="1" />
                <rect x="14" y="5" width="4" height="14" rx="1" />
              </svg>
            </button>
          </div>

          <div className="hidden sm:block rounded-full p-1 bg-[#120e0a]/90 border border-amber-500/40">
            <canvas
              ref={minimapRef}
              width={104}
              height={104}
              className="block rounded-full"
              aria-label="Arena radar minimap"
            />
          </div>
        </div>
      </div>

      {/* Bottom Controls: Mobile Dual-Thumb Controls OR Desktop Ability Bar */}
      {isTouchLayout ? (
        <div className="flex items-end justify-between w-full px-1 pb-2">
          {/* Bottom-Left: Virtual Analog Joystick */}
          <div
            ref={joystickRef}
            data-testid="mobile-joystick"
            role="application"
            aria-label="Movement joystick"
            style={{ touchAction: 'none' }}
            onTouchStart={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (joyTouchIdRef.current === null && e.changedTouches.length > 0) {
                const t = e.changedTouches[0];
                joyTouchIdRef.current = t.identifier;
                updateJoystickFromClient(t.clientX, t.clientY);
              }
            }}
            onTouchMove={(e) => {
              e.preventDefault();
              e.stopPropagation();
              for (let i = 0; i < e.changedTouches.length; i++) {
                const t = e.changedTouches[i];
                if (t.identifier === joyTouchIdRef.current) {
                  updateJoystickFromClient(t.clientX, t.clientY);
                  break;
                }
              }
            }}
            onTouchEnd={(e) => {
              e.preventDefault();
              e.stopPropagation();
              for (let i = 0; i < e.changedTouches.length; i++) {
                if (e.changedTouches[i].identifier === joyTouchIdRef.current) {
                  resetJoystick();
                  break;
                }
              }
            }}
            onTouchCancel={(e) => {
              e.preventDefault();
              resetJoystick();
            }}
            className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#120e0a]/75 border-2 border-amber-500/40 flex items-center justify-center"
          >
            <div className="w-16 h-16 rounded-full border border-amber-400/20" />
            <div
              className="absolute w-11 h-11 rounded-full bg-amber-400/90 border-2 border-amber-100 shadow-lg pointer-events-none"
              style={{
                transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              }}
            />
          </div>

          {/* Bottom-Right: Ergonomic Circular Action Pad */}
          <div
            data-testid="mobile-actions"
            style={{ touchAction: 'none' }}
            className="pointer-events-auto grid grid-cols-2 gap-2.5 items-end"
          >
            <button
              type="button"
              tabIndex={-1}
              aria-label="Guard and Parry"
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTriggerAction('guard-start');
              }}
              onTouchEnd={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTriggerAction('guard-end');
              }}
              onTouchCancel={() => onTriggerAction('guard-end')}
              onMouseDown={() => onTriggerAction('guard-start')}
              onMouseUp={() => onTriggerAction('guard-end')}
              className={`w-13 h-13 rounded-full border-2 flex flex-col items-center justify-center font-display text-[11px] font-bold ${
                hud.isGuarding
                  ? 'bg-sky-700/90 border-sky-300 text-white'
                  : 'bg-[#120e0a]/85 border-sky-400/55 text-sky-200'
              }`}
            >
              GUARD
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Sand Dash"
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTriggerAction('dash');
              }}
              onClick={() => onTriggerAction('dash')}
              className="w-13 h-13 rounded-full bg-[#120e0a]/85 border-2 border-amber-400/50 text-amber-100 flex flex-col items-center justify-center font-display text-[11px] font-bold"
            >
              {hud.dashCooldown > 0 ? `${hud.dashCooldown.toFixed(1)}` : 'DASH'}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={spec.specialName}
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTriggerAction('special');
              }}
              onClick={() => onTriggerAction('special')}
              className={`w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center font-display text-[11px] font-bold ${
                hud.specialCooldown <= 0
                  ? 'bg-amber-600/85 border-amber-300 text-white'
                  : 'bg-[#120e0a]/85 border-stone-600 text-stone-400'
              }`}
            >
              {hud.specialCooldown > 0 ? `${hud.specialCooldown.toFixed(1)}s` : 'SKILL'}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label="Primary Strike"
              onTouchStart={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onTriggerAction('attack');
              }}
              onClick={() => onTriggerAction('attack')}
              className="w-15 h-15 rounded-full bg-amber-500 active:bg-amber-400 border-2 border-amber-100 text-[#120d07] flex items-center justify-center font-display text-xs font-extrabold shadow-lg"
            >
              STRIKE
            </button>
          </div>
        </div>
      ) : (
        <div className="pointer-events-auto mx-auto flex items-center gap-2 px-3 py-2 rounded-lg bg-[#120e0a]/90 border border-amber-500/35">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerAction('attack');
            }}
            className="px-3 py-1.5 rounded bg-[#1d1710] hover:bg-amber-500/20 border border-amber-500/30 text-left cursor-pointer"
          >
            <div className="text-[10px] font-mono-num text-amber-300">[LMB / J]</div>
            <div className="text-xs font-semibold text-stone-100 whitespace-nowrap">Strike</div>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onMouseDown={() => onTriggerAction('guard-start')}
            onMouseUp={() => onTriggerAction('guard-end')}
            onMouseLeave={() => onTriggerAction('guard-end')}
            className={`px-3 py-1.5 rounded border text-left cursor-pointer ${
              hud.isGuarding
                ? 'bg-sky-900/75 border-sky-400'
                : 'bg-[#1d1710] hover:bg-amber-500/20 border-amber-500/30'
            }`}
          >
            <div className="text-[10px] font-mono-num text-sky-300">[RMB / Q]</div>
            <div className="text-xs font-semibold text-stone-100 whitespace-nowrap">Guard</div>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerAction('dash');
            }}
            className="px-3 py-1.5 rounded bg-[#1d1710] hover:bg-amber-500/20 border border-amber-500/30 text-left cursor-pointer"
          >
            <div className="text-[10px] font-mono-num text-amber-300">
              {hud.dashCooldown > 0 ? `${hud.dashCooldown.toFixed(1)}s` : '[Space]'}
            </div>
            <div className="text-xs font-semibold text-stone-100 whitespace-nowrap">Dash</div>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onTriggerAction('special');
            }}
            className={`px-3 py-1.5 rounded border text-left cursor-pointer ${
              hud.specialCooldown <= 0
                ? 'bg-amber-500/20 border-amber-400 hover:bg-amber-500/30'
                : 'bg-[#1d1710] border-stone-700 opacity-75'
            }`}
          >
            <div className="text-[10px] font-mono-num text-amber-300">
              {hud.specialCooldown > 0 ? `${hud.specialCooldown.toFixed(1)}s` : '[E]'}
            </div>
            <div className="text-xs font-semibold text-amber-100 whitespace-nowrap">
              {spec.specialName}
            </div>
          </button>
        </div>
      )}
    </div>
  );
};

import { useCallback, useEffect, useRef, useState } from 'react';
import { CutsceneOverlay } from './components/CutsceneOverlay';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { TitleScreen } from './components/TitleScreen';
import { audioEngine } from './game/audio';
import { CHAMPIONS, ChampionId } from './game/rules';
import { ArenaEngine, HudSnapshot } from './three/ArenaEngine';

const INITIAL_HUD: HudSnapshot = {
  mode: 'title',
  selectedChampion: 'ottoman',
  playerHp: CHAMPIONS.ottoman.maxHp,
  playerMaxHp: CHAMPIONS.ottoman.maxHp,
  dashCooldown: 0,
  dashMaxCooldown: 1.65,
  specialCooldown: 0,
  specialMaxCooldown: CHAMPIONS.ottoman.specialCooldown,
  isGuarding: false,
  aliveCount: 8,
  totalCount: 8,
  stormRadius: 64,
  inStorm: false,
  matchTime: 0,
  eliminations: 0,
  damageDealt: 0,
  playerPlacement: 1,
  winnerName: '',
  cutsceneTitle: '',
  cutsceneSubtitle: '',
  killFeed: [],
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ArenaEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const engine = new ArenaEngine(
      container,
      (snap) => {
        setHud(snap);
      },
      autostart,
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Support Enter / Space start handshake on Title screen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (hud.mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        engineRef.current?.startMatchWithCutscene();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.mode]);

  const handleSelectChampion = useCallback((id: ChampionId) => {
    engineRef.current?.selectChampion(id);
  }, []);

  const handleStart = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.startMatchWithCutscene();
  }, []);

  const handleSkipCutscene = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.skipCutscene();
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !audioEngine.isMuted();
    audioEngine.setMuted(next);
    setMuted(next);
  }, []);

  const handlePause = useCallback(() => {
    engineRef.current?.setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.setPaused(false);
  }, []);

  const handleRestart = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.startMatchWithCutscene();
  }, []);

  const handleTitle = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    engineRef.current?.enterTitleMode();
  }, []);

  const handleRenderMinimap = useCallback(
    (ctx: CanvasRenderingContext2D, size: number) => {
      engineRef.current?.renderMinimap(ctx, size);
    },
    [],
  );

  const handleTriggerAction = useCallback(
    (action: 'attack' | 'special' | 'dash' | 'guard-start' | 'guard-end') => {
      engineRef.current?.triggerPlayerAction(action);
    },
    [],
  );

  const handleTouchMove = useCallback((x: number, z: number) => {
    engineRef.current?.setTouchMove(x, z);
  }, []);

  const isCutscene =
    hud.mode === 'cutscene_intro' ||
    hud.mode === 'cutscene_duel' ||
    hud.mode === 'cutscene_victory';

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0e0b08]">
      {/* Dedicated isolated WebGL canvas mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {hud.mode === 'title' && (
        <TitleScreen
          selectedChampion={hud.selectedChampion}
          onSelectChampion={handleSelectChampion}
          onStart={handleStart}
        />
      )}

      {isCutscene && (
        <CutsceneOverlay
          title={hud.cutsceneTitle}
          subtitle={hud.cutsceneSubtitle}
          onSkip={handleSkipCutscene}
        />
      )}

      {hud.mode === 'playing' && (
        <GameHud
          hud={hud}
          muted={muted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onRenderMinimap={handleRenderMinimap}
          onTriggerAction={handleTriggerAction}
          onTouchMove={handleTouchMove}
        />
      )}

      {(hud.mode === 'paused' || hud.mode === 'gameover') && (
        <GameModals
          hud={hud}
          onResume={handleResume}
          onRestart={handleRestart}
          onTitle={handleTitle}
        />
      )}
    </main>
  );
}

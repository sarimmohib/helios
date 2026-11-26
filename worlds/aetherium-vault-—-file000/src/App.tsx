/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { JackpotOverlay } from './components/JackpotOverlay';
import { LabDockHUD } from './components/LabDockHUD';
import { VaultTitleOverlay } from './components/VaultTitleOverlay';
import { LAB_DEFINITIONS, type StageId } from './game/labs';
import {
  computeJackpotMetrics,
  createInitialVaultState,
  inspectSpecimen,
  revealStageHint,
  selectUnlockedStage,
  submitRiddleAnswer,
  unlockOuterVault,
  type VaultState,
} from './game/progression';
import { VaultViewport } from './three/VaultViewport';

function readAutostartParam(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [vaultState, setVaultState] = useState<VaultState>(() =>
    createInitialVaultState(readAutostartParam()),
  );
  const [activeSpecimenId, setActiveSpecimenId] = useState<string | null>(null);
  const [riddleOpen, setRiddleOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);

  // Sync document.body.dataset.state cleanly
  useEffect(() => {
    const bodyState =
      vaultState.currentStage === 'vault'
        ? 'title'
        : vaultState.currentStage === 'jackpot'
          ? 'gameover'
          : 'playing';
    document.body.dataset.state = bodyState;
  }, [vaultState.currentStage]);

  // Reset active specimen & close riddle drawer smoothly when entering a new unsolved stage
  useEffect(() => {
    const def = LAB_DEFINITIONS[vaultState.currentStage];
    setActiveSpecimenId(def.specimens[0]?.id ?? null);
    setRiddleOpen(false);
  }, [vaultState.currentStage]);

  const handleUnlockVault = useCallback(() => {
    soundEngine.playVaultUnlock();
    setVaultState((prev) => unlockOuterVault(prev));
  }, []);

  const handleSelectSpecimen = useCallback(
    (specimenId: string) => {
      const def = LAB_DEFINITIONS[vaultState.currentStage];
      soundEngine.playSpecimenScan(def.index);
      setActiveSpecimenId(specimenId);
      setVaultState((prev) => inspectSpecimen(prev, specimenId));
    },
    [vaultState.currentStage],
  );

  const handleHoverSpecimen = useCallback((specimenId: string | null) => {
    if (specimenId) {
      soundEngine.playHoverTick();
    }
  }, []);

  const handleSelectStage = useCallback((stage: StageId) => {
    setVaultState((prev) => selectUnlockedStage(prev, stage));
  }, []);

  const handleSubmitAnswer = useCallback(
    (answer: string): boolean => {
      let didSolve = false;
      setVaultState((prev) => {
        const res = submitRiddleAnswer(prev, answer);
        didSolve = res.solved;
        if (!res.solved) {
          soundEngine.playWrongAnswer();
        } else if (res.triggeredJackpot) {
          soundEngine.playJackpotFanfare();
        } else {
          soundEngine.playSectorSolved();
        }
        return res.nextState;
      });
      return didSolve;
    },
    [],
  );

  const handleRevealHint = useCallback(() => {
    setVaultState((prev) => revealStageHint(prev));
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleReset = useCallback(() => {
    setVaultState(createInitialVaultState(false));
    setRiddleOpen(false);
    setHudCollapsed(false);
  }, []);

  const handlePlayAgain = useCallback(() => {
    soundEngine.playVaultUnlock();
    setVaultState(createInitialVaultState(true));
    setRiddleOpen(false);
    setHudCollapsed(false);
  }, []);

  const handleExploreChambers = useCallback(() => {
    setVaultState((prev) => selectUnlockedStage(prev, 'file000'));
  }, []);

  // Global keyboard shortcuts (Title Enter/Space, Playing M/H/R)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;

      if (vaultState.currentStage === 'vault') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          handleUnlockVault();
        }
        return;
      }

      if (e.code === 'KeyM') {
        handleToggleMute();
      } else if (e.code === 'KeyH') {
        setHudCollapsed((prev) => !prev);
      } else if (e.code === 'KeyR' && vaultState.currentStage !== 'jackpot') {
        handleReset();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [vaultState.currentStage, handleUnlockVault, handleToggleMute, handleReset]);

  const jackpotMetrics = useMemo(
    () => computeJackpotMetrics(vaultState),
    [vaultState],
  );

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#07090e]">
      <VaultViewport
        currentStage={vaultState.currentStage}
        vaultDoorOpen={vaultState.vaultDoorOpen}
        solvedStages={vaultState.solvedStages}
        onSelectSpecimen={handleSelectSpecimen}
        onHoverSpecimen={handleHoverSpecimen}
      />

      {vaultState.currentStage === 'vault' && (
        <VaultTitleOverlay onUnlockVault={handleUnlockVault} />
      )}

      {vaultState.currentStage !== 'vault' && vaultState.currentStage !== 'jackpot' && (
        <LabDockHUD
          state={vaultState}
          activeSpecimenId={activeSpecimenId}
          riddleOpen={riddleOpen}
          muted={muted}
          hudCollapsed={hudCollapsed}
          onToggleRiddle={setRiddleOpen}
          onSelectStage={handleSelectStage}
          onSelectSpecimen={handleSelectSpecimen}
          onSubmitAnswer={handleSubmitAnswer}
          onRevealHint={handleRevealHint}
          onToggleMute={handleToggleMute}
          onToggleHud={() => setHudCollapsed((p) => !p)}
          onReset={handleReset}
        />
      )}

      {vaultState.currentStage === 'jackpot' && (
        <JackpotOverlay
          metrics={jackpotMetrics}
          onExploreChambers={handleExploreChambers}
          onPlayAgain={handlePlayAgain}
        />
      )}
    </main>
  );
}

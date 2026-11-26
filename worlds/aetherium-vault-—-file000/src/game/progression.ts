import { LAB_DEFINITIONS, LAB_SEQUENCE, STAGE_ORDER, type StageId } from './labs';

export interface VaultState {
  currentStage: StageId;
  highestUnlockedIndex: number;
  solvedStages: StageId[];
  hintsRevealed: StageId[];
  inspectedSpecimens: string[];
  attemptsCount: number;
  wrongAttemptsOnCurrent: number;
  lastError: string | null;
  startedAtMs: number | null;
  completedAtMs: number | null;
  vaultDoorOpen: boolean;
}

export interface JackpotMetrics {
  clearTimeSeconds: number;
  labsCleared: number;
  totalAttempts: number;
  hintsUsed: number;
  specimensInspected: number;
  precisionRating: string;
}

export function createInitialVaultState(autostart = false, nowMs = Date.now()): VaultState {
  if (autostart) {
    return {
      currentStage: 'lab1',
      highestUnlockedIndex: 1,
      solvedStages: [],
      hintsRevealed: [],
      inspectedSpecimens: [],
      attemptsCount: 0,
      wrongAttemptsOnCurrent: 0,
      lastError: null,
      startedAtMs: nowMs,
      completedAtMs: null,
      vaultDoorOpen: true,
    };
  }

  return {
    currentStage: 'vault',
    highestUnlockedIndex: 0,
    solvedStages: [],
    hintsRevealed: [],
    inspectedSpecimens: [],
    attemptsCount: 0,
    wrongAttemptsOnCurrent: 0,
    lastError: null,
    startedAtMs: null,
    completedAtMs: null,
    vaultDoorOpen: false,
  };
}

export function normalizeAnswer(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, ' ');
}

export function unlockOuterVault(state: VaultState, nowMs = Date.now()): VaultState {
  if (state.currentStage !== 'vault') {
    return state;
  }
  return {
    ...state,
    currentStage: 'lab1',
    highestUnlockedIndex: Math.max(state.highestUnlockedIndex, 1),
    startedAtMs: state.startedAtMs ?? nowMs,
    vaultDoorOpen: true,
    lastError: null,
  };
}

export function inspectSpecimen(state: VaultState, specimenId: string): VaultState {
  if (state.inspectedSpecimens.includes(specimenId)) {
    return state;
  }
  return {
    ...state,
    inspectedSpecimens: [...state.inspectedSpecimens, specimenId],
  };
}

export function revealStageHint(state: VaultState, stageId: StageId = state.currentStage): VaultState {
  if (state.hintsRevealed.includes(stageId)) {
    return state;
  }
  return {
    ...state,
    hintsRevealed: [...state.hintsRevealed, stageId],
  };
}

export function selectUnlockedStage(state: VaultState, targetStage: StageId): VaultState {
  const targetIdx = STAGE_ORDER.indexOf(targetStage);
  if (targetIdx < 0 || targetIdx > state.highestUnlockedIndex) {
    return state;
  }
  if (targetStage === 'vault') {
    return state;
  }
  return {
    ...state,
    currentStage: targetStage,
    lastError: null,
    wrongAttemptsOnCurrent: 0,
  };
}

export interface SubmitRiddleResult {
  nextState: VaultState;
  solved: boolean;
  unlockedStage: StageId | null;
  triggeredJackpot: boolean;
}

export function submitRiddleAnswer(
  state: VaultState,
  rawAnswer: string,
  nowMs = Date.now(),
): SubmitRiddleResult {
  const stage = state.currentStage;
  const def = LAB_DEFINITIONS[stage];

  if (!def || def.acceptedAnswers.length === 0) {
    return {
      nextState: state,
      solved: false,
      unlockedStage: null,
      triggeredJackpot: false,
    };
  }

  const normalized = normalizeAnswer(rawAnswer);
  if (!normalized) {
    return {
      nextState: {
        ...state,
        lastError: 'Enter an answer before submitting the cipher.',
      },
      solved: false,
      unlockedStage: null,
      triggeredJackpot: false,
    };
  }

  const isCorrect = def.acceptedAnswers.some((ans) => normalizeAnswer(ans) === normalized);

  if (!isCorrect) {
    return {
      nextState: {
        ...state,
        attemptsCount: state.attemptsCount + 1,
        wrongAttemptsOnCurrent: state.wrongAttemptsOnCurrent + 1,
        lastError: `Cipher mismatch for ${def.code}. Inspect the 3D specimens or request a hint.`,
      },
      solved: false,
      unlockedStage: null,
      triggeredJackpot: false,
    };
  }

  const updatedSolved = state.solvedStages.includes(stage)
    ? state.solvedStages
    : [...state.solvedStages, stage];

  const currentIdx = STAGE_ORDER.indexOf(stage);
  const nextStage = STAGE_ORDER[currentIdx + 1] ?? stage;
  const nextUnlockedIndex = Math.max(state.highestUnlockedIndex, currentIdx + 1);
  const isJackpot = nextStage === 'jackpot';

  return {
    nextState: {
      ...state,
      currentStage: nextStage,
      highestUnlockedIndex: nextUnlockedIndex,
      solvedStages: updatedSolved,
      attemptsCount: state.attemptsCount + 1,
      wrongAttemptsOnCurrent: 0,
      lastError: null,
      completedAtMs: isJackpot ? nowMs : state.completedAtMs,
    },
    solved: true,
    unlockedStage: nextStage,
    triggeredJackpot: isJackpot,
  };
}

export function computeJackpotMetrics(state: VaultState, nowMs = Date.now()): JackpotMetrics {
  const endMs = state.completedAtMs ?? nowMs;
  const startMs = state.startedAtMs ?? endMs;
  const clearTimeSeconds = Math.max(1, Math.round((endMs - startMs) / 1000));
  const labsCleared = LAB_SEQUENCE.filter((id) => state.solvedStages.includes(id)).length;
  const hintsUsed = state.hintsRevealed.length;
  const totalAttempts = state.attemptsCount;

  let precisionRating = 'A+ Apex Cryptographer';
  if (totalAttempts > 10 || hintsUsed >= 4) {
    precisionRating = 'B Vault Explorer';
  } else if (totalAttempts > 6 || hintsUsed >= 2) {
    precisionRating = 'A Sector Specialist';
  }

  return {
    clearTimeSeconds,
    labsCleared,
    totalAttempts,
    hintsUsed,
    specimensInspected: state.inspectedSpecimens.length,
    precisionRating,
  };
}

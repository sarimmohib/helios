import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  RotateCcw,
  Volume2,
  VolumeX,
  Check,
} from 'lucide-react';
import { LAB_DEFINITIONS, LAB_SEQUENCE, STAGE_ORDER, type StageId } from '../game/labs';
import type { VaultState } from '../game/progression';

interface LabDockHUDProps {
  state: VaultState;
  activeSpecimenId: string | null;
  riddleOpen: boolean;
  muted: boolean;
  hudCollapsed: boolean;
  onToggleRiddle: (open: boolean) => void;
  onSelectStage: (stage: StageId) => void;
  onSelectSpecimen: (specimenId: string) => void;
  onSubmitAnswer: (answer: string) => boolean;
  onRevealHint: () => void;
  onToggleMute: () => void;
  onToggleHud: () => void;
  onReset: () => void;
}

export function LabDockHUD({
  state,
  activeSpecimenId,
  riddleOpen,
  muted,
  hudCollapsed,
  onToggleRiddle,
  onSelectStage,
  onSelectSpecimen,
  onSubmitAnswer,
  onRevealHint,
  onToggleMute,
  onToggleHud,
  onReset,
}: LabDockHUDProps) {
  const [answerText, setAnswerText] = useState('');
  const [solvedFlash, setSolvedFlash] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const def = LAB_DEFINITIONS[state.currentStage];
  const isSolvedCurrent = state.solvedStages.includes(state.currentStage);
  const hintRevealed = state.hintsRevealed.includes(state.currentStage);

  const activeSpecimen =
    def.specimens.find((s) => s.id === activeSpecimenId) ?? def.specimens[0] ?? null;

  useEffect(() => {
    setAnswerText('');
  }, [state.currentStage]);

  useEffect(() => {
    if (riddleOpen && !isSolvedCurrent) {
      const id = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(id);
    }
  }, [riddleOpen, isSolvedCurrent, state.currentStage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onSubmitAnswer(answerText);
    if (ok) {
      setAnswerText('');
      setSolvedFlash(`${def.code} UNLOCKED`);
      window.setTimeout(() => setSolvedFlash(null), 1800);
    }
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 md:p-6">
      {/* Top Perimeter Row */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Sector Readout & Vault Sockets */}
        <div className="pointer-events-auto px-4 py-3 rounded-lg bg-[#090d16]/88 border border-white/12 shadow-lg max-w-md">
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-slate-400">
            <span style={{ color: def.accentHex }} className="font-semibold">
              {def.code}
            </span>
            <span aria-hidden="true">·</span>
            <span>{def.oreName}</span>
          </div>
          <h1 className="font-display text-lg md:text-xl font-bold text-slate-50 leading-tight mt-0.5">
            {def.title}
          </h1>

          {/* 5 Sector Sockets (4 Ore Labs + FILE000) */}
          <div className="flex items-center gap-2 mt-2" aria-label="Sector progression">
            {LAB_SEQUENCE.map((stageId, idx) => {
              const solved = state.solvedStages.includes(stageId);
              const active = state.currentStage === stageId;
              const stageDef = LAB_DEFINITIONS[stageId];
              return (
                <div
                  key={stageId}
                  className="flex items-center gap-1.5"
                  title={stageDef.title}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <polygon
                      points="8,1 14.5,4.75 14.5,11.25 8,15 1.5,11.25 1.5,4.75"
                      fill={
                        solved
                          ? stageDef.accentHex
                          : active
                            ? 'rgba(255,255,255,0.18)'
                            : 'rgba(255,255,255,0.04)'
                      }
                      stroke={solved || active ? stageDef.accentHex : 'rgba(148,163,184,0.35)'}
                      strokeWidth="1.4"
                    />
                  </svg>
                  <span className="font-mono-tabular text-[11px] text-slate-400">
                    {idx < 4 ? `0${idx + 1}` : 'F000'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top-Right Compact Utility Icons */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            className="w-10 h-10 rounded-lg bg-[#090d16]/88 border border-white/12 hover:border-white/30 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleHud();
            }}
            aria-label={hudCollapsed ? 'Show controls' : 'Hide controls'}
            title={hudCollapsed ? 'Show controls (H)' : 'Hide controls (H)'}
            className="w-10 h-10 rounded-lg bg-[#090d16]/88 border border-white/12 hover:border-white/30 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            {hudCollapsed ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onReset();
            }}
            aria-label="Reset vault expedition"
            title="Reset vault (R)"
            className="w-10 h-10 rounded-lg bg-[#090d16]/88 border border-white/12 hover:border-white/30 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Sector Unlock Confirmation Banner (top-center, non-blocking) */}
      {solvedFlash && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-20 px-5 py-2 rounded-lg bg-emerald-950/95 border border-emerald-400/55 text-emerald-200 font-display text-sm font-semibold tracking-wider flex items-center gap-2 shadow-xl">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{solvedFlash}</span>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="flex flex-col items-center w-full">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleHud();
          }}
          className="pointer-events-auto px-4 py-1.5 rounded-t-lg bg-[#090d16]/92 border border-b-0 border-white/12 text-xs font-medium text-slate-300 hover:text-white flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Controls</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls</span>
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="pointer-events-auto w-full max-w-[920px] rounded-xl bg-[#090d16]/92 border border-white/12 shadow-2xl p-4 flex flex-col gap-3">
            {/* Row 1: Sector Navigation Tabs + Riddle Trigger */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white/[0.04] border border-white/8">
                {LAB_SEQUENCE.map((stageId, idx) => {
                  const stageIdx = STAGE_ORDER.indexOf(stageId);
                  const locked = stageIdx > state.highestUnlockedIndex;
                  const active = state.currentStage === stageId;
                  const solved = state.solvedStages.includes(stageId);
                  const label = idx < 4 ? `Lab 0${idx + 1}` : 'FILE000';
                  return (
                    <button
                      key={stageId}
                      type="button"
                      disabled={locked}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectStage(stageId);
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold font-display tracking-wide transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                        active
                          ? 'bg-slate-100 text-slate-950'
                          : locked
                            ? 'text-slate-600 cursor-not-allowed'
                            : 'text-slate-300 hover:text-white hover:bg-white/8 cursor-pointer'
                      }`}
                    >
                      {locked && <Lock className="w-3 h-3" />}
                      {solved && !active && <Check className="w-3 h-3 text-emerald-400" />}
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleRiddle(!riddleOpen);
                  }}
                  style={
                    !riddleOpen
                      ? { backgroundColor: def.accentHex, color: '#06080c' }
                      : undefined
                  }
                  className={`px-4 py-2 rounded-lg text-xs font-display font-bold tracking-wider uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    riddleOpen
                      ? 'bg-white/10 text-slate-100 hover:bg-white/15 border border-white/15'
                      : 'hover:opacity-90'
                  }`}
                >
                  {riddleOpen
                    ? 'Close Riddle Console'
                    : isSolvedCurrent
                      ? 'View Solved Cipher'
                      : state.currentStage === 'file000'
                        ? 'Crack FILE000 Riddle'
                        : 'Solve Lab Riddle'}
                </button>
              </div>
            </div>

            {/* Row 2: Specimen Scanner Strip (synced with 3D raycast clicks) */}
            {def.specimens.length > 0 && !riddleOpen && (
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-white/10">
                <div className="flex flex-wrap items-center gap-1.5">
                  {def.specimens.map((spec) => {
                    const isSelected = activeSpecimen?.id === spec.id;
                    const scanned = state.inspectedSpecimens.includes(spec.id);
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectSpecimen(spec.id);
                        }}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                          isSelected
                            ? 'bg-white/12 text-white border-white/25'
                            : 'bg-transparent text-slate-300 border-white/8 hover:border-white/20 hover:text-white'
                        }`}
                      >
                        {spec.label}
                        {scanned ? ' · Scanned' : ''}
                      </button>
                    );
                  })}
                </div>

                {activeSpecimen && (
                  <div className="text-xs text-slate-300 md:text-right max-w-md">
                    <span className="font-mono-tabular text-slate-400 mr-2">
                      {activeSpecimen.reading}
                    </span>
                    <span className="text-slate-200">{activeSpecimen.clue}</span>
                  </div>
                )}
              </div>
            )}

            {/* Expandable Riddle Console */}
            {riddleOpen && (
              <div className="pt-3 border-t border-white/10 flex flex-col gap-3">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                  <p className="text-sm md:text-[15px] text-slate-100 leading-relaxed max-w-2xl">
                    {def.riddlePrompt}
                  </p>

                  {!isSolvedCurrent && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onRevealHint();
                      }}
                      className="px-3 py-1.5 rounded-md bg-white/8 hover:bg-white/14 border border-white/12 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>{hintRevealed ? 'Hint Shown' : 'Show Hint'}</span>
                    </button>
                  )}
                </div>

                {hintRevealed && (
                  <p className="text-xs text-amber-300 bg-amber-950/40 border border-amber-500/25 rounded-md px-3 py-2">
                    Hint: {def.riddleHint}
                  </p>
                )}

                {isSolvedCurrent ? (
                  <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs">
                    <div className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>
                        Sector seal breached with key{' '}
                        <strong className="font-mono-tabular text-white">
                          {def.canonicalAnswer}
                        </strong>
                        .
                      </span>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
                    <label htmlFor="riddle-answer-input" className="sr-only">
                      Enter riddle answer for {def.title}
                    </label>
                    <input
                      ref={inputRef}
                      id="riddle-answer-input"
                      type="text"
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      placeholder={
                        state.currentStage === 'file000'
                          ? 'Enter 3-letter FILE000 master key...'
                          : 'Enter cipher answer...'
                      }
                      autoComplete="off"
                      className="flex-1 px-4 py-2.5 rounded-lg bg-black/50 border border-white/18 focus:border-sky-400 focus:outline-none text-sm text-white placeholder:text-slate-500 font-mono-tabular"
                    />
                    <button
                      type="submit"
                      style={{ backgroundColor: def.accentHex, color: '#06080c' }}
                      className="px-6 py-2.5 rounded-lg font-display font-bold text-xs tracking-wider uppercase cursor-pointer hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                    >
                      Submit Answer
                    </button>
                  </form>
                )}

                {state.lastError && !isSolvedCurrent && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 text-xs text-rose-300 bg-rose-950/45 border border-rose-500/30 rounded-md px-3 py-2"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{state.lastError}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

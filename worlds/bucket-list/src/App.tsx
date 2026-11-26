import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Moon,
  RotateCcw,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { DestinationDetail } from './components/DestinationDetail';
import { EarthGlobe } from './components/EarthGlobe';
import { DESTINATIONS, type RegionId } from './data/destinations';
import { getAdjacentDestination } from './utils/geo';
import {
  computeBucketListStats,
  filterDestinations,
  resolveDestinationSelection,
  toggleIdInList,
} from './utils/travelFilters';

const REGION_LINKS: { id: RegionId; label: string }[] = [
  { id: 'all', label: 'All Places' },
  { id: 'europe', label: 'Europe' },
  { id: 'middle-east', label: 'Middle East' },
  { id: 'asia-pacific', label: 'Asia-Pacific' },
  { id: 'americas', label: 'Americas' },
];

const STORAGE_THEME_KEY = 'orbital-atlas-theme';
const STORAGE_VISITED_KEY = 'orbital-atlas-visited';
const STORAGE_TASKS_KEY = 'orbital-atlas-tasks';

function readStoredArray(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [region, setRegion] = useState<RegionId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');
  const [resetSignal, setResetSignal] = useState(0);

  const [visitedIds, setVisitedIds] = useState<string[]>(() =>
    readStoredArray(STORAGE_VISITED_KEY)
  );
  const [completedTaskIds, setCompletedTaskIds] = useState<string[]>(() =>
    readStoredArray(STORAGE_TASKS_KEY)
  );

  // Sync Tailwind .dark class on <html> and body canvas classes
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      document.body.className =
        'bg-[#060911] text-slate-100 antialiased selection:bg-sky-500/30';
    } else {
      root.classList.remove('dark');
      document.body.className =
        'bg-[#F6F8FB] text-slate-900 antialiased selection:bg-sky-500/20';
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_VISITED_KEY, JSON.stringify(visitedIds));
    } catch {
      // Ignore storage failures
    }
  }, [visitedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_TASKS_KEY,
        JSON.stringify(completedTaskIds)
      );
    } catch {
      // Ignore storage failures
    }
  }, [completedTaskIds]);

  // Keyboard shortcut 'H' to toggle bottom dock when no text input is focused
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const filteredDestinations = useMemo(
    () => filterDestinations(DESTINATIONS, region, searchQuery),
    [region, searchQuery]
  );

  const selectedDestination = useMemo(
    () => DESTINATIONS.find((d) => d.id === selectedId) ?? null,
    [selectedId]
  );

  const stats = useMemo(
    () =>
      computeBucketListStats(DESTINATIONS, {
        visitedIds,
        completedTaskIds,
      }),
    [visitedIds, completedTaskIds]
  );

  const handleSelectDestination = useCallback((id: string) => {
    setSelectedId((prev) => resolveDestinationSelection(prev, id));
  }, []);

  const handleCloseDetail = useCallback(() => {
    setSelectedId(null);
  }, []);

  const handleNavigateDetail = useCallback(
    (direction: 'prev' | 'next') => {
      if (!selectedId) return;
      const pool =
        filteredDestinations.length > 0 ? filteredDestinations : DESTINATIONS;
      const adjacent = getAdjacentDestination(pool, selectedId, direction);
      if (adjacent) {
        setSelectedId(adjacent.id);
      }
    },
    [filteredDestinations, selectedId]
  );

  const handleToggleVisited = useCallback((id: string) => {
    setVisitedIds((prev) => toggleIdInList(prev, id));
  }, []);

  const handleToggleTask = useCallback((taskId: string) => {
    setCompletedTaskIds((prev) => toggleIdInList(prev, taskId));
  }, []);

  const handleResetFiltersAndOrbit = useCallback(() => {
    setRegion('all');
    setSearchQuery('');
    setSelectedId(null);
    setResetSignal((n) => n + 1);
  }, []);

  const visitedSet = useMemo(() => new Set(visitedIds), [visitedIds]);

  return (
    <div className="relative h-dvh w-screen overflow-hidden flex flex-col bg-[#F6F8FB] dark:bg-[#060911] text-slate-900 dark:text-slate-100">
      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="relative z-40 h-11 sm:h-14 px-4 sm:px-6 flex items-center justify-between gap-8 border-b border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A0F1A] shrink-0">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleResetFiltersAndOrbit();
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
        >
          Orbital Atlas
        </a>

        {/* Zone 2: Concise Region Filter Links */}
        <nav
          aria-label="Filter destinations by region"
          className="hidden md:flex items-center gap-6 overflow-x-auto"
        >
          {REGION_LINKS.map((item) => {
            const active = region === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRegion(item.id)}
                aria-pressed={active}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'text-sky-600 dark:text-sky-400 border-sky-600 dark:border-sky-400'
                    : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary Theme Toggle Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            data-testid="theme-toggle-btn"
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:border-sky-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                <span>Dark Mode</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Main 3D Orbital Stage */}
      <main className="relative flex-1 flex flex-col lg:flex-row overflow-hidden">
        <div
          className={`relative min-w-0 ${
            selectedDestination
              ? 'w-full h-[35%] min-h-[210px] max-h-[285px] shrink-0 lg:h-full lg:max-h-none lg:flex-1'
              : 'w-full flex-1 min-h-0 h-full'
          }`}
        >
          <EarthGlobe
            destinations={filteredDestinations}
            selectedId={selectedId}
            visitedIds={visitedIds}
            theme={theme}
            onSelectDestination={handleSelectDestination}
            resetSignal={resetSignal}
          />

          {/* Quiet Orbital Editorial Headline (Top-Left Space Corner) */}
          <div
            className={`pointer-events-none absolute top-3 left-3 sm:top-5 sm:left-6 z-10 max-w-[350px] ${
              selectedDestination ? 'hidden lg:block' : 'block'
            }`}
          >
            <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-white text-balance">
              World Bucket List
            </h1>
            {!selectedDestination && (
              <p className="mt-1 text-[11px] sm:text-xs leading-relaxed text-slate-300 max-w-[280px]">
                Drag to orbit Earth and tap any pin for maps, photography, and travel conditions.
              </p>
            )}
            <p
              className="mt-1 text-[11px] sm:text-xs font-mono tabular-nums text-sky-300 whitespace-nowrap"
              data-testid="bucket-stats-summary"
            >
              {stats.totalDestinations} destinations · {stats.visitedCount} visited ·{' '}
              {stats.completedTasksCount}/{stats.totalTasks} highlights
            </p>
          </div>

          {/* Unified Collapsible Bottom Destination Dock */}
          <div
            className={`absolute left-1/2 -translate-x-1/2 z-20 w-[calc(100%-20px)] sm:w-[calc(100%-24px)] max-w-[780px] transition-transform duration-200 ${
              selectedDestination ? 'hidden lg:block' : 'block'
            } ${
              dockCollapsed ? 'bottom-2 translate-y-[calc(100%-30px)]' : 'bottom-2.5 sm:bottom-4 translate-y-0'
            }`}
          >
            {/* Collapse / Expand Handle */}
            <div className="flex justify-center mb-1.5">
              <button
                type="button"
                onClick={() => setDockCollapsed((prev) => !prev)}
                aria-expanded={!dockCollapsed}
                aria-label={dockCollapsed ? 'Show destination dock' : 'Hide destination dock'}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-white/95 dark:bg-[#0D131F]/95 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700/80 shadow-sm hover:border-sky-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap"
              >
                {dockCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Show Destinations</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Hide Dock</span>
                  </>
                )}
              </button>
            </div>

            {/* Dock Surface (Solid/High-Opacity, zero backdrop-blur over WebGL) */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/96 dark:bg-[#0D131F]/96 shadow-xl p-2 sm:p-2.5 space-y-2">
              {/* Top Utility Strip: Search + Mobile Region Selector + Orbit Reset */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[130px]">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Switzerland, Baku, Tokyo..."
                    aria-label="Search bucket list destinations"
                    className="w-full pl-8 pr-8 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                {/* Compact Mobile Region Selector */}
                <div className="md:hidden">
                  <label htmlFor="mobile-region-select" className="sr-only">
                    Filter by region
                  </label>
                  <select
                    id="mobile-region-select"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as RegionId)}
                    className="px-2.5 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                  >
                    {REGION_LINKS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleResetFiltersAndOrbit}
                  aria-label="Reset globe view and filters"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-500 dark:hover:border-sky-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Orbit</span>
                </button>
              </div>

              {/* Destination Quick-Jump Rail */}
              {filteredDestinations.length === 0 ? (
                <div className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 text-xs text-slate-600 dark:text-slate-400">
                  <span>No destinations match &ldquo;{searchQuery}&rdquo;.</span>
                  <button
                    type="button"
                    onClick={handleResetFiltersAndOrbit}
                    className="font-medium text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    Show all 8 destinations
                  </button>
                </div>
              ) : (
                <div
                  className="flex items-center sm:flex-wrap sm:justify-center gap-1.5 overflow-x-auto sm:overflow-visible pb-0.5 atlas-scroll"
                  role="list"
                  aria-label="Bucket list destinations"
                >
                  {filteredDestinations.map((dest) => {
                    const isActive = dest.id === selectedId;
                    const isVisited = visitedSet.has(dest.id);
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => handleSelectDestination(dest.id)}
                        aria-pressed={isActive}
                        data-dock-id={dest.id}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 border-sky-600 dark:border-sky-400'
                            : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-sky-500 dark:hover:border-sky-400'
                        }`}
                      >
                        {isVisited ? (
                          <Check
                            className={`w-3 h-3 shrink-0 ${
                              isActive
                                ? 'text-white dark:text-slate-950'
                                : 'text-emerald-500'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <span
                            aria-hidden="true"
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: isActive
                                ? 'currentColor'
                                : dest.accentHex,
                            }}
                          />
                        )}
                        <span>{dest.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Destination Detail Drawer (Map View + Images + Travel Conditions) */}
        {selectedDestination && (
          <DestinationDetail
            destination={selectedDestination}
            theme={theme}
            isVisited={visitedSet.has(selectedDestination.id)}
            completedTaskIds={completedTaskIds}
            tempUnit={tempUnit}
            onToggleTempUnit={() =>
              setTempUnit((prev) => (prev === 'C' ? 'F' : 'C'))
            }
            onToggleVisited={handleToggleVisited}
            onToggleTask={handleToggleTask}
            onNavigate={handleNavigateDetail}
            onClose={handleCloseDetail}
          />
        )}
      </main>
    </div>
  );
}

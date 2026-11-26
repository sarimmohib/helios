import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudSun,
  Compass,
  Droplets,
  Expand,
  Plane,
  ShieldCheck,
  Sun,
  Wallet,
  Wind,
  X,
} from 'lucide-react';
import type { BucketListDestination } from '../data/destinations';
import {
  formatCoordinates,
  formatTempRange,
  getLocalTimeForTimezone,
} from '../utils/geo';
import { ImageLightbox } from './ImageLightbox';
import { LocationMapView } from './LocationMapView';

interface DestinationDetailProps {
  destination: BucketListDestination;
  theme: 'dark' | 'light';
  isVisited: boolean;
  completedTaskIds: string[];
  tempUnit: 'C' | 'F';
  onToggleTempUnit: () => void;
  onToggleVisited: (id: string) => void;
  onToggleTask: (taskId: string) => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  onClose: () => void;
}

export const DestinationDetail: React.FC<DestinationDetailProps> = ({
  destination,
  theme,
  isVisited,
  completedTaskIds,
  tempUnit,
  onToggleTempUnit,
  onToggleVisited,
  onToggleTask,
  onNavigate,
  onClose,
}) => {
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [localTime, setLocalTime] = useState(() =>
    getLocalTimeForTimezone(destination.timezone)
  );

  // Reset image index & refresh local clock when destination changes
  useEffect(() => {
    setActiveImageIdx(0);
    setLightboxOpen(false);
    setLocalTime(getLocalTimeForTimezone(destination.timezone));
    const timer = window.setInterval(() => {
      setLocalTime(getLocalTimeForTimezone(destination.timezone));
    }, 30000);
    return () => window.clearInterval(timer);
  }, [destination]);

  // Escape closes drawer (unless lightbox is handling Escape)
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !lightboxOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, onClose]);

  const activePhoto = destination.images[activeImageIdx] ?? destination.images[0];
  const { travelConditions } = destination;
  const completedSet = new Set(completedTaskIds);
  const doneInDest = destination.bucketListItems.filter((item) =>
    completedSet.has(item.id)
  ).length;

  return (
    <>
      <aside
        aria-label={`${destination.name} travel dossier`}
        data-testid="destination-detail-panel"
        className="relative z-30 w-full flex-1 min-h-0 lg:flex-none lg:w-[540px] xl:w-[640px] lg:h-full bg-white dark:bg-[#0D131F] border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 flex flex-col shadow-2xl transition-colors duration-200"
      >
        {/* Sticky Drawer Header */}
        <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2.5 sm:gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mb-1">
              <span>{destination.regionLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{destination.country}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums inline-flex items-center gap-1 whitespace-nowrap">
                <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                {localTime}
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
              {destination.name}
            </h2>
            <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
              {formatCoordinates(destination.lat, destination.lng)}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleVisited(destination.id)}
              aria-pressed={isVisited}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                isVisited
                  ? 'bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700'
                  : 'bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-sky-500 dark:hover:border-sky-400'
              }`}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isVisited ? 'Visited' : 'Mark Visited'}</span>
            </button>

            <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
              <button
                type="button"
                onClick={() => onNavigate('prev')}
                aria-label="Previous destination"
                className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('next')}
                aria-label="Next destination"
                className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${destination.name} details and zoom out`}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto atlas-scroll px-4 sm:px-6 py-5 sm:py-6 space-y-7 sm:space-y-8">
          {/* Editorial Lead Summary */}
          <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
            {destination.summary}
          </p>

          {/* 1. Destination Photography Gallery */}
          <section aria-labelledby="gallery-heading" className="space-y-3">
            <div className="flex items-center justify-between">
              <h3
                id="gallery-heading"
                className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
              >
                Destination Photography
              </h3>
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                aria-label={`View ${destination.name} photography fullscreen`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
              >
                <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Expand</span>
              </button>
            </div>

            {activePhoto && (
              <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 aspect-video">
                {failedImages[activePhoto.src] ? (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-slate-200">
                    <Compass className="w-8 h-8 text-sky-400 mb-2" aria-hidden="true" />
                    <span className="font-display font-semibold">{destination.name}</span>
                    <span className="text-xs text-slate-400 mt-1">
                      {activePhoto.locationLabel}
                    </span>
                  </div>
                ) : (
                  <img
                    src={activePhoto.src}
                    alt={activePhoto.caption}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [activePhoto.src]: true,
                      }))
                    }
                    onClick={() => setLightboxOpen(true)}
                    className="w-full h-full object-cover cursor-zoom-in"
                  />
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-4 pointer-events-none">
                  <p className="text-xs font-medium text-sky-300">
                    {activePhoto.locationLabel}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-100 mt-0.5">
                    {activePhoto.caption}
                  </p>
                </div>
              </div>
            )}

            {destination.images.length > 1 && (
              <div className="grid grid-cols-2 gap-3">
                {destination.images.map((img, idx) => {
                  const isCurrent = idx === activeImageIdx;
                  return (
                    <button
                      key={img.src}
                      type="button"
                      onClick={() => setActiveImageIdx(idx)}
                      aria-label={`Show photo: ${img.locationLabel}`}
                      aria-pressed={isCurrent}
                      className={`group text-left rounded-lg overflow-hidden border transition-colors ${
                        isCurrent
                          ? 'border-sky-500 ring-1 ring-sky-500'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600'
                      }`}
                    >
                      <div className="aspect-[16/9] bg-slate-100 dark:bg-slate-900 overflow-hidden">
                        {failedImages[img.src] ? (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 to-slate-950 text-slate-300 text-xs font-medium px-2 text-center">
                            {img.locationLabel}
                          </div>
                        ) : (
                          <img
                            src={img.src}
                            alt={img.locationLabel}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({
                                ...prev,
                                [img.src]: true,
                              }))
                            }
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <div className="px-2.5 py-1.5 text-xs font-medium truncate text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900/90">
                        {img.locationLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* 2. Interactive Regional Map View */}
          <LocationMapView destination={destination} theme={theme} />

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* 3. All Travel Conditions */}
          <section aria-labelledby="conditions-heading" className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3
                  id="conditions-heading"
                  className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
                >
                  Travel Conditions &amp; Logistics
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {travelConditions.weather.conditionLabel} · {travelConditions.weather.seasonSummary}
                </p>
              </div>

              <button
                type="button"
                onClick={onToggleTempUnit}
                aria-label={`Switch temperature unit to °${tempUnit === 'C' ? 'F' : 'C'}`}
                className="px-2.5 py-1 rounded-md text-xs font-mono font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors whitespace-nowrap shrink-0"
              >
                °{tempUnit}
              </button>
            </div>

            {/* Weather Metrics Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <CloudSun className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                  <span>Temperature</span>
                </div>
                <div className="mt-1.5 text-base font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {formatTempRange(
                    travelConditions.weather.tempLowC,
                    travelConditions.weather.tempHighC,
                    tempUnit
                  )}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Droplets className="w-3.5 h-3.5 text-sky-500" aria-hidden="true" />
                  <span>Rain / Humidity</span>
                </div>
                <div className="mt-1.5 text-base font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {travelConditions.weather.precipitationChance} · {travelConditions.weather.humidityPercent}%
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Wind className="w-3.5 h-3.5 text-teal-500" aria-hidden="true" />
                  <span>Wind Speed</span>
                </div>
                <div className="mt-1.5 text-base font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {travelConditions.weather.windKmh} km/h
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60">
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Sun className="w-3.5 h-3.5 text-orange-500" aria-hidden="true" />
                  <span>Daylight &amp; UV</span>
                </div>
                <div className="mt-1.5 text-base font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {travelConditions.weather.daylightHours}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  UV {travelConditions.weather.uvIndex}
                </div>
              </div>
            </div>

            {/* Structured Logistics & Seasonal Cards (Single-Elevation) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Best Time to Visit */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <Calendar className="w-4 h-4 text-sky-500" aria-hidden="true" />
                  <span>Best Time to Visit</span>
                </div>
                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Peak Window</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {travelConditions.bestTimeToVisit.primaryWindow}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Shoulder Season</dt>
                    <dd className="text-slate-700 dark:text-slate-300 mt-0.5">
                      {travelConditions.bestTimeToVisit.shoulderWindow}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Seasonal Note</dt>
                    <dd className="text-slate-600 dark:text-slate-400 mt-0.5">
                      {travelConditions.bestTimeToVisit.seasonalNote}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Entry, Visa & Transit */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <Plane className="w-4 h-4 text-sky-500" aria-hidden="true" />
                  <span>Entry, Flights &amp; Transit</span>
                </div>
                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Visa Policy</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      {travelConditions.entryAndLogistics.visaPolicy}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Gateway &amp; Flight Time</dt>
                    <dd className="text-slate-700 dark:text-slate-300 mt-0.5">
                      {travelConditions.entryAndLogistics.gatewayAirport} ·{' '}
                      <span className="font-mono">
                        {travelConditions.entryAndLogistics.flightHoursAvg}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Local Transit &amp; Power</dt>
                    <dd className="text-slate-600 dark:text-slate-400 mt-0.5">
                      {travelConditions.entryAndLogistics.transitTip} Driving:{' '}
                      {travelConditions.entryAndLogistics.drivingSide} · Plug:{' '}
                      {travelConditions.entryAndLogistics.powerPlug}.
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Currency, Budget & Language */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <Wallet className="w-4 h-4 text-sky-500" aria-hidden="true" />
                  <span>Currency, Budget &amp; Language</span>
                </div>
                <dl className="space-y-2 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Currency &amp; Daily Budget</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                      <span className="font-mono">
                        {travelConditions.moneyAndCulture.currencyCode}
                      </span>{' '}
                      ({travelConditions.moneyAndCulture.currencyName}) ·{' '}
                      <span className="font-mono tabular-nums">
                        {travelConditions.moneyAndCulture.dailyBudgetUSD}
                      </span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Language &amp; Greeting</dt>
                    <dd className="text-slate-700 dark:text-slate-300 mt-0.5">
                      {travelConditions.moneyAndCulture.language} — &ldquo;
                      {travelConditions.moneyAndCulture.greetingPhrase}&rdquo;
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Tipping Etiquette</dt>
                    <dd className="text-slate-600 dark:text-slate-400 mt-0.5">
                      {travelConditions.moneyAndCulture.tippingNorm}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Packing & Safety Advisory */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/40 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 dark:text-slate-100">
                  <ShieldCheck className="w-4 h-4 text-sky-500" aria-hidden="true" />
                  <span>Packing &amp; Local Advisory</span>
                </div>
                <div className="space-y-2 text-xs">
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Essential Gear</p>
                    <ul className="mt-1 space-y-1 text-slate-800 dark:text-slate-200 list-disc list-inside">
                      {travelConditions.packingAndAdvisory.essentialGear.map((gear) => (
                        <li key={gear}>{gear}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-slate-500 dark:text-slate-400">Safety &amp; Etiquette</p>
                    <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                      {travelConditions.packingAndAdvisory.safetyAndEtiquette}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* 4. Bucket List Experiences Checklist */}
          <section aria-labelledby="checklist-heading" className="space-y-3 pb-4">
            <div className="flex items-center justify-between">
              <h3
                id="checklist-heading"
                className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100"
              >
                Bucket List Experiences
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {doneInDest} / {destination.bucketListItems.length} completed
              </span>
            </div>

            <div className="space-y-2">
              {destination.bucketListItems.map((item) => {
                const checked = completedSet.has(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      checked
                        ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/60'
                        : 'bg-slate-50 dark:bg-slate-900/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleTask(item.id)}
                      className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-emerald-600 focus:ring-sky-500"
                    />
                    <span
                      className={`text-sm ${
                        checked
                          ? 'line-through text-slate-500 dark:text-slate-400'
                          : 'text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        </div>
      </aside>

      {lightboxOpen && (
        <ImageLightbox
          images={destination.images}
          activeIndex={activeImageIdx}
          destinationName={destination.name}
          onClose={() => setLightboxOpen(false)}
          onChangeIndex={setActiveImageIdx}
        />
      )}
    </>
  );
};

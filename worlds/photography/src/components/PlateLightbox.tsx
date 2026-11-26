import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { type PhotoPlate } from '../utils/skillsData';
import { getDisciplineName } from '../utils/showcaseLogic';
import { lowQualitySrc, preloadFullImage } from '../utils/imageQuality';

interface PlateLightboxProps {
  plate: PhotoPlate | null;
  currentIndex: number;
  totalCount: number;
  onClose: () => void;
  onNext: () => void;
  onPrev: () => void;
}

export function PlateLightbox({
  plate,
  currentIndex,
  totalCount,
  onClose,
  onNext,
  onPrev,
}: PlateLightboxProps) {
  const prefersReducedMotion = useReducedMotion();
  const [imageSrc, setImageSrc] = useState('');
  const [hdReady, setHdReady] = useState(false);

  useEffect(() => {
    if (!plate) return;
    setImageSrc(lowQualitySrc(plate.src));
    setHdReady(false);
    return preloadFullImage(plate.src, () => {
      setImageSrc(plate.src);
      setHdReady(true);
    });
  }, [plate?.id, plate?.src]);

  useEffect(() => {
    if (!plate) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') onNext();
      else if (e.key === 'ArrowLeft') onPrev();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [plate, onClose, onNext, onPrev]);

  return (
    <AnimatePresence>
      {plate && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Plate ${plate.plateNumber}: ${plate.title}`}
          data-testid="plate-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050609]/95 p-4 md:p-8"
          onClick={onClose}
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative grid max-h-[92vh] w-full max-w-6xl grid-cols-1 overflow-hidden rounded-2xl border border-white/12 bg-[#0B0D13] lg:grid-cols-12"
          >
            {/* Close Button */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close plate viewer"
              className="absolute top-4 right-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#07080B]/90 text-[#E8E6E1] transition-colors hover:border-[#E89A3C] hover:text-white focus-visible:outline-2 focus-visible:outline-[#E89A3C]"
            >
              <X className="h-5 w-5" />
            </button>

            {/* Interactive Swipeable Media Viewport */}
            <motion.div
              drag={prefersReducedMotion ? false : 'x'}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                if (info.offset.x < -70) onNext();
                else if (info.offset.x > 70) onPrev();
              }}
              className="relative flex min-h-[300px] items-center justify-center bg-[#06070A] p-4 lg:col-span-8 lg:min-h-[560px] lg:p-6"
            >
              <img
                src={imageSrc || lowQualitySrc(plate.src)}
                alt={plate.title}
                data-quality={hdReady ? 'hd' : 'preview'}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-auto rounded-lg object-contain select-none"
              />
              <span className="pointer-events-none absolute bottom-4 left-4 rounded border border-white/15 bg-black/60 px-2 py-1 font-mono text-[10px] tracking-widest text-white/70">
                {hdReady ? 'FULL RES' : 'PREVIEW · LOADING HD'}
              </span>
            </motion.div>

            {/* Craft & EXIF Breakdown Panel */}
            <div className="flex flex-col justify-between border-t border-white/[0.08] p-6 lg:col-span-4 lg:border-t-0 lg:border-l lg:p-8">
              <div>
                <p className="font-mono text-xs text-[#E89A3C] tabular-nums">
                  Plate {plate.plateNumber} · {currentIndex + 1} of {totalCount}
                </p>
                <p className="mt-1 text-xs text-[#9DA3B0]">
                  {getDisciplineName(plate.discipline)}
                </p>
                <h2 className="mt-4 font-[family-name:var(--font-display)] text-3xl leading-tight font-medium text-[#F5F3EE]">
                  {plate.title}
                </h2>
                <p className="mt-2 text-sm font-medium text-[#D6D3CD]">{plate.technique}</p>
                <p className="mt-4 text-sm leading-relaxed text-[#A3A8B5]">{plate.craftNote}</p>

                {/* Tabular Optical Specs */}
                <dl className="mt-7 grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-6">
                  <div>
                    <dt className="text-xs text-[#8E93A0]">Focal Length</dt>
                    <dd className="mt-1 font-mono text-sm text-[#F5F3EE] tabular-nums">
                      {plate.specs.focalLength}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#8E93A0]">Aperture</dt>
                    <dd className="mt-1 font-mono text-sm text-[#F5F3EE] tabular-nums">
                      {plate.specs.aperture}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#8E93A0]">Shutter Speed</dt>
                    <dd className="mt-1 font-mono text-sm text-[#F5F3EE] tabular-nums">
                      {plate.specs.shutter}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[#8E93A0]">Sensitivity</dt>
                    <dd className="mt-1 font-mono text-sm text-[#F5F3EE] tabular-nums">
                      ISO {plate.specs.iso}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-8 flex items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
                <button
                  type="button"
                  onClick={onPrev}
                  aria-label="Previous plate"
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-[#E8E6E1] transition-colors hover:border-[#E89A3C] hover:text-white focus-visible:outline-2 focus-visible:outline-[#E89A3C] whitespace-nowrap"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  onClick={onNext}
                  aria-label="Next plate"
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#E89A3C] px-4 py-2 text-xs font-semibold text-[#090B10] transition-colors hover:bg-[#F3AA50] focus-visible:outline-2 focus-visible:outline-[#E89A3C] whitespace-nowrap"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

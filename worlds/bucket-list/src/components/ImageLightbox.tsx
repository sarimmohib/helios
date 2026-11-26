import React, { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { DestinationImage } from '../data/destinations';

interface ImageLightboxProps {
  images: DestinationImage[];
  activeIndex: number;
  destinationName: string;
  onClose: () => void;
  onChangeIndex: (nextIndex: number) => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  images,
  activeIndex,
  destinationName,
  onClose,
  onChangeIndex,
}) => {
  const current = images[activeIndex] ?? images[0];

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && images.length > 1) {
        onChangeIndex((activeIndex + 1) % images.length);
      }
      if (e.key === 'ArrowLeft' && images.length > 1) {
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeIndex, images.length, onChangeIndex, onClose]);

  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${destinationName} photography lightbox`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/92 p-4 sm:p-8"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl w-full flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between text-slate-200">
          <div className="text-sm font-medium">
            <span>{destinationName}</span>
            <span className="mx-2 text-slate-500" aria-hidden="true">·</span>
            <span className="text-slate-400">{current.locationLabel}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close photo lightbox"
            className="p-2 rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="relative rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
          <img
            src={current.src}
            alt={current.caption}
            referrerPolicy="no-referrer"
            className="w-full max-h-[75vh] object-contain mx-auto"
          />

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  onChangeIndex((activeIndex - 1 + images.length) % images.length)
                }
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-black/75 border border-white/15 text-white hover:bg-black transition-colors"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-black/75 border border-white/15 text-white hover:bg-black transition-colors"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}
        </div>

        <p className="text-sm text-slate-300">{current.caption}</p>
      </div>
    </div>
  );
};

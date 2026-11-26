import React from 'react';

interface CutsceneOverlayProps {
  title: string;
  subtitle: string;
  onSkip: () => void;
}

export const CutsceneOverlay: React.FC<CutsceneOverlayProps> = ({
  title,
  subtitle,
  onSkip,
}) => {
  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* Top Cinema Letterbox Bar */}
      <div className="h-14 bg-[#090705] border-b border-amber-500/20 flex items-center justify-end px-4 sm:px-6 pointer-events-auto">
        <button
          type="button"
          onClick={onSkip}
          className="min-h-[40px] sm:min-h-[36px] px-3.5 py-1.5 rounded border border-amber-500/40 bg-[#1a140e] hover:bg-amber-500/20 text-xs font-medium text-amber-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          Skip Cutscene [Space]
        </button>
      </div>

      {/* Bottom Cinema Letterbox Bar with Narrative Caption */}
      <div className="min-h-20 bg-[#090705] border-t border-amber-500/20 px-4 sm:px-6 py-3 flex flex-col items-center justify-center text-center">
        <h2 className="font-display text-base sm:text-lg md:text-2xl font-bold tracking-widest text-amber-300">
          {title}
        </h2>
        <p className="mt-0.5 text-xs md:text-sm text-stone-200 max-w-2xl">
          {subtitle}
        </p>
      </div>
    </div>
  );
};

interface VaultTitleOverlayProps {
  onUnlockVault: () => void;
}

export function VaultTitleOverlay({ onUnlockVault }: VaultTitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Top minimal crest */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <svg
            width="28"
            height="28"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="text-sky-400"
          >
            <polygon
              points="14,2 25,8.5 25,19.5 14,26 3,19.5 3,8.5"
              stroke="currentColor"
              strokeWidth="1.75"
            />
            <circle cx="14" cy="14" r="4.5" stroke="currentColor" strokeWidth="1.5" />
            <line x1="14" y1="2" x2="14" y2="9.5" stroke="currentColor" strokeWidth="1.25" />
            <line x1="14" y1="18.5" x2="14" y2="26" stroke="currentColor" strokeWidth="1.25" />
          </svg>
          <span className="font-display text-sm font-semibold tracking-[0.18em] text-slate-200 uppercase">
            Aetherium Archive
          </span>
        </div>

        <span className="font-mono-tabular text-xs text-slate-400">
          4 Ore Sectors · FILE000
        </span>
      </div>

      {/* Bottom negative-space title lockup & primary CTA */}
      <div className="flex flex-col items-center text-center gap-5 pb-2">
        <div className="pointer-events-auto flex flex-col items-center gap-4 px-8 py-6 rounded-xl bg-[#090d16]/88 border border-white/12 shadow-2xl max-w-xl">
          {/* Bespoke inline SVG Title Emblem */}
          <svg
            width="440"
            height="48"
            viewBox="0 0 440 48"
            fill="none"
            role="img"
            aria-label="Aetherium Vault"
            className="w-full max-w-[380px] h-auto"
          >
            <path
              d="M8 24H46M394 24H432"
              stroke="#38BDF8"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <polygon
              points="54,24 60,18 66,24 60,30"
              stroke="#38BDF8"
              strokeWidth="1.5"
              fill="rgba(56,189,248,0.18)"
            />
            <polygon
              points="374,24 380,18 386,24 380,30"
              stroke="#38BDF8"
              strokeWidth="1.5"
              fill="rgba(56,189,248,0.18)"
            />
            <text
              x="220"
              y="30"
              textAnchor="middle"
              fill="#F8FAFC"
              fontFamily="'Chakra Petch', sans-serif"
              fontWeight="700"
              fontSize="20"
              letterSpacing="4"
            >
              AETHERIUM VAULT
            </text>
          </svg>

          <p className="text-sm md:text-[15px] text-slate-300 leading-relaxed max-w-md text-balance">
            Breach the titanium bulkhead, inspect four specialized ore laboratories, and crack the FILE000 master cipher.
          </p>

          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onUnlockVault();
            }}
            className="px-7 py-3 rounded-lg bg-sky-500 hover:bg-sky-400 active:bg-sky-600 text-slate-950 font-display font-bold text-sm tracking-wider uppercase transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300 whitespace-nowrap"
          >
            Unlock Outer Vault
          </button>
        </div>

        <p className="text-xs text-slate-400 tracking-wide">
          Drag to Orbit · Scroll to Zoom · Enter or Space to Unlock
        </p>
      </div>
    </div>
  );
}

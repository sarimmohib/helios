interface FooterProps {
  onNavigateSection: (sectionId: string) => void;
}

export function Footer({ onNavigateSection }: FooterProps) {
  return (
    <footer className="border-t border-neutral-200 bg-[#141518] py-10 text-white">
      <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <span className="font-display text-2xl font-bold tracking-tight text-white">
            TERRE BATTUE
          </span>
          <p className="mt-1 text-xs text-white/65">
            Red Clay Tennis · Babolat Pure Aero · Multi-Sport Discipline
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-6 text-xs font-medium text-white/75"
        >
          <a
            href="#court"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('court');
            }}
            className="hover:text-white transition-colors"
          >
            Court
          </a>
          <a
            href="#mentality"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('mentality');
            }}
            className="hover:text-white transition-colors"
          >
            Icons
          </a>
          <a
            href="#radar"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('radar');
            }}
            className="hover:text-white transition-colors"
          >
            Skill Radar
          </a>
          <a
            href="#quotes"
            onClick={(e) => {
              e.preventDefault();
              onNavigateSection('quotes');
            }}
            className="hover:text-white transition-colors"
          >
            Quotes
          </a>
        </nav>
      </div>
    </footer>
  );
}

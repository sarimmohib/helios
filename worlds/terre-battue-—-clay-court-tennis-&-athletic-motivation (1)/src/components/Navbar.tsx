import { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';

interface NavbarProps {
  onNavigateSection: (sectionId: string) => void;
}

const NAV_ITEMS = [
  { id: 'court', label: 'Court' },
  { id: 'mentality', label: 'Icons' },
  { id: 'radar', label: 'Skill Radar' },
  { id: 'quotes', label: 'Quotes' },
];

export function Navbar({ onNavigateSection }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileOpen(false);
    onNavigateSection(sectionId);
  };

  return (
    <header className="relative z-30 w-full">
      <div className="flex items-center justify-between gap-8 rounded-full border border-white/15 bg-black/35 px-4 py-2.5 backdrop-blur-md sm:px-6">
        <a
          href="#court"
          onClick={(e) => {
            e.preventDefault();
            handleLinkClick('court');
          }}
          className="font-display text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E6F02A]"
        >
          TERRE BATTUE
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-white/85"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.id);
              }}
              className="whitespace-nowrap shrink-0 transition-colors duration-150 hover:text-white hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#E6F02A]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleLinkClick('radar')}
            className="hidden sm:inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#141518] whitespace-nowrap shrink-0 transition-transform duration-150 hover:bg-[#E6F02A] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
          >
            <span>Explore Radar</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white md:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E6F02A]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="mt-2 flex flex-col gap-1 rounded-2xl border border-white/15 bg-[#141518]/95 p-3 backdrop-blur-lg md:hidden"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.id);
              }}
              className="flex min-h-[44px] items-center rounded-xl px-4 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}

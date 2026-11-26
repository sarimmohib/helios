/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { ClayCourtHero } from './components/ClayCourtHero';
import { Footer } from './components/Footer';
import { PlayerMotivationSlide } from './components/PlayerMotivationSlide';
import { QuoteShowcase } from './components/QuoteShowcase';
import { SkillRadarSection } from './components/SkillRadarSection';

export default function App() {
  const [activeQuoteIndex, setActiveQuoteIndex] = useState(0);

  const handleNavigateSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSpotlightQuote = (index: number) => {
    setActiveQuoteIndex(index);
    handleNavigateSection('court');
  };

  return (
    <div className="min-h-screen bg-[#F7F5F2] text-[#141518]">
      <main>
        <ClayCourtHero
          activeQuoteIndex={activeQuoteIndex}
          onSelectQuoteIndex={setActiveQuoteIndex}
          onNavigateSection={handleNavigateSection}
        />

        <PlayerMotivationSlide />

        <SkillRadarSection />

        <QuoteShowcase
          activeQuoteIndex={activeQuoteIndex}
          onSpotlightQuote={handleSpotlightQuote}
        />
      </main>

      <Footer onNavigateSection={handleNavigateSection} />
    </div>
  );
}

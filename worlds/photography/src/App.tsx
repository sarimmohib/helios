import { useCallback, useMemo, useState } from 'react';
import { PlateLightbox } from './components/PlateLightbox';
import { SpatialPlateStage } from './components/SpatialPlateStage';
import { type DisciplineId, PHOTO_PLATES, type PhotoPlate } from './utils/skillsData';
import {
  filterPlatesByDiscipline,
  getAdjacentPlateIndex,
  getDisciplineCounts,
} from './utils/showcaseLogic';

export default function App() {
  const [activeDiscipline, setActiveDiscipline] = useState<DisciplineId>('all');
  const [selectedPlateId, setSelectedPlateId] = useState<string | null>(null);

  const filteredPlates = useMemo(
    () => filterPlatesByDiscipline(PHOTO_PLATES, activeDiscipline),
    [activeDiscipline],
  );

  const disciplineCounts = useMemo(() => getDisciplineCounts(PHOTO_PLATES), []);

  const selectedIndex = useMemo(() => {
    if (!selectedPlateId) return -1;
    return filteredPlates.findIndex((p) => p.id === selectedPlateId);
  }, [selectedPlateId, filteredPlates]);

  const selectedPlate =
    selectedIndex >= 0 ? filteredPlates[selectedIndex] ?? null : null;

  const handleInspectPlate = useCallback((plate: PhotoPlate) => {
    setSelectedPlateId(plate.id);
  }, []);

  const handleNextPlate = useCallback(() => {
    if (filteredPlates.length === 0 || selectedIndex < 0) return;
    const nextIdx = getAdjacentPlateIndex(selectedIndex, filteredPlates.length, 'next');
    const nextPlate = filteredPlates[nextIdx];
    if (nextPlate) setSelectedPlateId(nextPlate.id);
  }, [filteredPlates, selectedIndex]);

  const handlePrevPlate = useCallback(() => {
    if (filteredPlates.length === 0 || selectedIndex < 0) return;
    const prevIdx = getAdjacentPlateIndex(selectedIndex, filteredPlates.length, 'prev');
    const prevPlate = filteredPlates[prevIdx];
    if (prevPlate) setSelectedPlateId(prevPlate.id);
  }, [filteredPlates, selectedIndex]);

  return (
    <main
      data-view-mode="spatial-only"
      data-active-discipline={activeDiscipline}
      data-plate-count={filteredPlates.length}
      className="h-dvh w-screen overflow-hidden bg-black text-[#E8E6E1]"
    >
      <SpatialPlateStage
        plates={filteredPlates}
        activeDiscipline={activeDiscipline}
        disciplineCounts={disciplineCounts}
        onSelectDiscipline={setActiveDiscipline}
        onInspectPlate={handleInspectPlate}
      />

      <PlateLightbox
        plate={selectedPlate}
        currentIndex={selectedIndex}
        totalCount={filteredPlates.length}
        onClose={() => setSelectedPlateId(null)}
        onNext={handleNextPlate}
        onPrev={handlePrevPlate}
      />
    </main>
  );
}

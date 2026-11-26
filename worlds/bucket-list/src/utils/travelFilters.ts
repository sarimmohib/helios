import type { BucketListDestination, RegionId } from '../data/destinations';

export interface BucketListProgress {
  visitedIds: string[];
  completedTaskIds: string[];
}

export interface BucketListStats {
  totalDestinations: number;
  visitedCount: number;
  plannedCount: number;
  totalTasks: number;
  completedTasksCount: number;
}

export function filterDestinations(
  destinations: BucketListDestination[],
  region: RegionId,
  searchQuery: string
): BucketListDestination[] {
  const query = searchQuery.trim().toLowerCase();

  return destinations.filter((dest) => {
    const matchesRegion = region === 'all' || dest.region === region;
    if (!matchesRegion) return false;

    if (!query) return true;
    return (
      dest.name.toLowerCase().includes(query) ||
      dest.country.toLowerCase().includes(query) ||
      dest.regionLabel.toLowerCase().includes(query) ||
      dest.tagline.toLowerCase().includes(query)
    );
  });
}

export function computeBucketListStats(
  destinations: BucketListDestination[],
  progress: BucketListProgress
): BucketListStats {
  const validDestIds = new Set(destinations.map((d) => d.id));
  const visitedCount = progress.visitedIds.filter((id) => validDestIds.has(id)).length;

  const allTaskIds = new Set(
    destinations.flatMap((d) => d.bucketListItems.map((item) => item.id))
  );
  const completedTasksCount = progress.completedTaskIds.filter((id) =>
    allTaskIds.has(id)
  ).length;

  return {
    totalDestinations: destinations.length,
    visitedCount,
    plannedCount: destinations.length - visitedCount,
    totalTasks: allTaskIds.size,
    completedTasksCount,
  };
}

export function toggleIdInList(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((item) => item !== id) : [...list, id];
}

export function resolveDestinationSelection(
  currentId: string | null,
  tappedId: string
): string | null {
  return currentId === tappedId ? null : tappedId;
}

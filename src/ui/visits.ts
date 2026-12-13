// Remembers which spots and places were visited (per browser). Storage may be unavailable; never throw.
import { interactions, places } from '../content/resume.ko.ts';
import type { PlaceId } from '../content/types.ts';
import { bus } from './bus.ts';

const KEY = 'th-portfolio:seen';

const load = (): Set<string> => {
  try {
    const ids = JSON.parse(localStorage.getItem(KEY) ?? '[]') as string[];
    return new Set(ids.filter((id) => id in interactions));
  } catch {
    return new Set();
  }
};

const seen = load();
const placeOf = (contentId: string): PlaceId | undefined => interactions[contentId]?.place;

export const isSeen = (contentId: string): boolean => seen.has(contentId);
export const isVisited = (id: PlaceId): boolean => [...seen].some((c) => placeOf(c) === id);
export const visitedCount = (): number => places.filter((p) => isVisited(p.id)).length;

/** A spot's card was opened: the marker turns white and its place counts as visited. */
export function markSeen(contentId: string): void {
  if (seen.has(contentId) || !(contentId in interactions)) return;
  const place = placeOf(contentId)!;
  const firstInPlace = !isVisited(place);
  seen.add(contentId);
  try {
    localStorage.setItem(KEY, JSON.stringify([...seen]));
  } catch {
    // private mode / blocked storage: keep the in-memory state only
  }
  if (firstInPlace) bus.emit('visited', { place });
}

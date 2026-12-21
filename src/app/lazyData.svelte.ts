/* The guide's heavy tables, loaded on first use as their own chunks (the service worker precaches them for offline). */
import type * as CollectiblesModule from '../model/collectibles.ts';
import type * as StreetViewsModule from '../model/streetviews.ts';

export const lazyData = $state({
  collectibles: null as typeof CollectiblesModule | null,
  streetViews: null as typeof StreetViewsModule | null,
});

let collectiblesLoading: Promise<typeof CollectiblesModule> | null = null;
export function loadCollectibles() {
  collectiblesLoading ??= import('../model/collectibles.ts').then((module) => (lazyData.collectibles = module));
  return collectiblesLoading;
}
let streetViewsLoading: Promise<typeof StreetViewsModule> | null = null;
export function loadStreetViews() {
  streetViewsLoading ??= import('../model/streetviews.ts').then((module) => (lazyData.streetViews = module));
  return streetViewsLoading;
}

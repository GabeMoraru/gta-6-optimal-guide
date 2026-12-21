/* Street-level crops of the game's map for steps and collectibles (a lazy chunk). Images live in public/maps/. */
import streetViewsData from './data/streetviews.json' with {type: 'json'};
import type {StreetView} from './types.ts';

export const STREET_VIEWS = streetViewsData.streetViews as unknown as Record<string, StreetView[]>;

/* Collectible sets and their 1,215 items (a lazy chunk: src/app/lazyData.svelte.ts loads it on first use). */
import collectiblesData from './data/collectibles.json' with {type: 'json'};
import type {Collectible, CollectibleSet} from './types.ts';

export const COLLECTIBLE_SETS = collectiblesData.sets as CollectibleSet[];
export const COLLECTIBLES = collectiblesData.items as unknown as Collectible[];
export const COLLECTIBLES_BY_SET = new Map<string, Collectible[]>(COLLECTIBLE_SETS.map((set) => [set.id, []]));
for (const item of COLLECTIBLES) {
  const list = COLLECTIBLES_BY_SET.get(item.set);
  if (!list) throw new Error('collectible ' + item.id + ' in unknown set ' + item.set);
  list.push(item);
}
/** how many to find for the set to count as complete: what 100% needs, else the game's total, else what's listed */
export const targetOf = (set: CollectibleSet) =>
  set.needed || set.total || (COLLECTIBLES_BY_SET.get(set.id)?.length ?? 0);
/** card sets are listed together, under "Cards" */
export const isCardSet = (set: CollectibleSet) => set.id.startsWith('cards-');
export const setLabel = (set: CollectibleSet) => set.label.replace(/^Cards · /, '');
const SET_LABEL_BY_ID = new Map(COLLECTIBLE_SETS.map((set) => [set.id, set.label]));
/** "Cocaine Flamingo 01" in Cocaine Flamingos → "01": the name only repeats the set, so a row (under its region's
    heading) needs just the number. null for a real name ("Burg Facility 2" is a place, not a serial) */
export function serialOf(item: Collectible): string | null {
  const numberedName = /^(.+?)\s+(\d+)$/.exec(item.name);
  return numberedName && SET_LABEL_BY_ID.get(item.set)?.startsWith(numberedName[1]) ? numberedName[2] : null;
}

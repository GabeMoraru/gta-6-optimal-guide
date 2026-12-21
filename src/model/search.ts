/* Search and the one filter menu over the route (ported from the Mac guide's matches()): every word of the query must
   appear somewhere in a step's text; the filters narrow by type, who plays it, done, and missables. */
import {playableBy, type Step} from './guide.ts';
import {matchesQuery} from './text.ts';
import type {Preferences} from './progress.ts';

export type StepFilters = Pick<Preferences, 'types' | 'who' | 'hideDone' | 'onlyMissables'>;

const haystackByStepId = new Map<string, string>();
/** everything a player might type to find a step: title, where, reward, miss, place label, tips, bring, approach, spots */
export function searchHaystackOf(step: Step): string {
  let haystack = haystackByStepId.get(step.id);
  if (haystack === undefined) {
    haystack = [
      step.t,
      step.where,
      step.reward,
      step.miss,
      step.position?.label,
      ...step.tips,
      ...step.bring,
      ...Object.values(step.approach ?? {}),
      ...(step.position?.spots ?? []).map((spot) => spot[2]),
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    haystackByStepId.set(step.id, haystack);
  }
  return haystack;
}

/** every filter off */
export const noFilters = (): StepFilters => ({types: [], who: 'all', hideDone: false, onlyMissables: false});

/** how many filters are on (the badge on the Filter button) */
export const activeFilterCount = (filters: StepFilters) =>
  filters.types.length + Number(filters.who !== 'all') + Number(filters.hideDone) + Number(filters.onlyMissables);

/** the step passes the filters and contains every word of `query` (an empty query matches everything) */
export function stepMatches(step: Step, query: string, filters: StepFilters, done: Record<string, number>) {
  if (filters.types.length && !filters.types.includes(step.type)) return false;
  if (!playableBy(step, filters.who)) return false;
  if (filters.hideDone && step.id in done) return false;
  if (filters.onlyMissables && !step.miss) return false;
  return matchesQuery(searchHaystackOf(step), query.trim());
}

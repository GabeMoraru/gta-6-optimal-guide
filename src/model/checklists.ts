/* The Checklists tab's rules: collectibles grouped by region, searched, counted; trophies by tier. Pure: callers pass
   the player's found/earned maps. */
import {matchesQuery} from './text.ts';
import type {Collectible, Trophy, TrophyTier} from './types.ts';

export const TROPHY_TIERS: TrophyTier[] = ['Platinum', 'Gold', 'Silver', 'Bronze'];
/** how many collectible rows a set screen draws before "Show more" (stunts lists ~400) */
export const COLLECTIBLE_PAGE_SIZE = 60;

export interface RegionGroup {
  region: string;
  items: Collectible[];
}
/** items grouped by region: regions in order of first appearance, items in listed order within each */
export function groupByRegion(items: Collectible[]): RegionGroup[] {
  const groups = new Map<string, Collectible[]>();
  for (const item of items) {
    const region = item.region || 'Elsewhere';
    const list = groups.get(region);
    if (list) list.push(item);
    else groups.set(region, [item]);
  }
  return [...groups].map(([region, regionItems]) => ({region, items: regionItems}));
}

export const countFound = (found: Record<string, true>, items: Collectible[]) =>
  items.filter((item) => found[item.id]).length;

/** every word of the query in the item's name, region or note */
export const collectibleMatchesQuery = (item: Collectible, query: string) =>
  matchesQuery([item.name, item.region, item.note].join(' ').toLowerCase(), query);
/** every word of the query in the trophy's name, description or tip */
export const trophyMatchesQuery = (trophy: Trophy, query: string) =>
  matchesQuery([trophy.name, trophy.desc, trophy.tip].join(' ').toLowerCase(), query);

/**
 * One page of a set's matching items, grouped by region: the first `limit` matches in region order, so "Show more"
 * pages flow region by region. `hiddenCount` = matches past the page.
 */
export function pageOfItems(items: Collectible[], query: string, limit: number) {
  const inRegionOrder = groupByRegion(items).flatMap((group) => group.items);
  const matching = query.trim() ? inRegionOrder.filter((item) => collectibleMatchesQuery(item, query)) : inRegionOrder;
  return {
    regions: groupByRegion(matching.slice(0, limit)),
    matchingCount: matching.length,
    hiddenCount: Math.max(0, matching.length - limit),
  };
}

export interface TierSection {
  tier: TrophyTier;
  trophies: Trophy[];
  earned: number;
}
/** trophies matching the query, by tier (Platinum first), each with how many are earned; empty tiers left out */
export function trophiesByTier(trophies: Trophy[], earned: Record<string, true>, query: string): TierSection[] {
  const matching = query.trim() ? trophies.filter((trophy) => trophyMatchesQuery(trophy, query)) : trophies;
  return TROPHY_TIERS.map((tier) => {
    const ofTier = matching.filter((trophy) => trophy.tier === tier);
    return {tier, trophies: ofTier, earned: ofTier.filter((trophy) => earned[trophy.id]).length};
  }).filter((section) => section.trophies.length > 0);
}

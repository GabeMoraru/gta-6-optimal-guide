/* The app's screens and the one navigator that moves between them (kit/navigation.svelte.ts). The root of the stack is
   a tab (ui/parts/TabBar.svelte); pushed screens sit above it. Switching tabs starts that tab's stack afresh, iOS
   style, and tapping the current tab pops back to its root. Components move with these helpers. */
import {viewTransition} from '../kit/motion.ts';
import {createNavigator} from '../kit/navigation.svelte.ts';

export type TabName = 'route' | 'map' | 'lists' | 'story';
export const TABS: {name: TabName; label: string}[] = [
  {name: 'route', label: 'Route'},
  {name: 'map', label: 'Map'},
  {name: 'lists', label: 'Checklists'},
  {name: 'story', label: 'Story'},
];

export type AppRoute =
  | {screen: 'tab'; tab: TabName; focusStepId?: string; focusCollectibleId?: string}
  | {screen: 'step'; stepId: string}
  | {screen: 'chapter'; chapterKey: string}
  | {screen: 'set'; setId: string}
  | {screen: 'trophies'}
  /** a chapter just finished: the celebration */
  | {screen: 'chapterDone'; chapter: number};

export const navigator = createNavigator<AppRoute>({screen: 'tab', tab: 'route'});

/** the tab under the pushed screens */
export const tabs = $state({current: 'route' as TabName});

/** shows a tab's root screen, cross-faded (the current tab: back to its root) */
export function showTab(tab: TabName, focus: {focusStepId?: string; focusCollectibleId?: string} = {}) {
  const focused = !!(focus.focusStepId || focus.focusCollectibleId);
  if (tab === tabs.current && navigator.depth > 1 && !focused) return navigator.popToHome();
  resetToTab(tab, focus);
}
/** a tab's root screen in place of the whole stack, cross-faded (the celebration's Keep going: Route, never a slide) */
export const resetToTab = (tab: TabName, focus: {focusStepId?: string; focusCollectibleId?: string} = {}) =>
  viewTransition('fade', () => {
    tabs.current = tab;
    navigator.resetTo({screen: 'tab', tab, ...focus});
  });
/** the map tab, flown to a step's pin */
export const showStepOnMap = (stepId: string) => showTab('map', {focusStepId: stepId});
/** the map tab, flown to a collectible (its set's layer turned on) */
export const showCollectibleOnMap = (collectibleId: string) => showTab('map', {focusCollectibleId: collectibleId});
export const openStep = (stepId: string) => navigator.push({screen: 'step', stepId});

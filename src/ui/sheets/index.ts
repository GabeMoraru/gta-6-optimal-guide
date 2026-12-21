/* Every sheet's one door: components open sheets only through these openers (kit/sheets.svelte.ts openSheet), never
   by importing another sheet. A heavy sheet passes a loader (() => import(...)) so its code loads on first open. */
import {openSheet} from '../../kit/sheets.svelte.ts';
import SettingsSheet from './SettingsSheet.svelte';

export const openSettings = () => openSheet('Settings', SettingsSheet, {});
/** the Add to Home Screen guide: a miniature iPhone acting out each tap (lazy: only Safari visitors see it) */
export const openHomeScreenGuide = () =>
  openSheet('Add to Home Screen', () => import('./HomeScreenGuideSheet.svelte'), {});
/** search every step, with the one filter menu */
export const openSearch = () => openSheet('Search', () => import('./SearchSheet.svelte'), {});
/** "I have an hour as Lucia" */
export const openPlanner = () => openSheet('Plan a session', () => import('./PlannerSheet.svelte'), {});
/** the open missables before the next point of no return */
export const openMissables = () => openSheet('Before it’s gone', () => import('./MissablesSheet.svelte'), {});
/** pick the current story mission ("I'm here") */
export const openStoryPicker = () => openSheet('Where are you?', () => import('./StoryPickerSheet.svelte'), {});

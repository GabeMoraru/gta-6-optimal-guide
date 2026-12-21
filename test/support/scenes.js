// The app's moments to test from (app-owned: list your screens and sheets here). Each scene is built in the page from
// the app's own modules (window.T) and real state, then shown. Waits that the app makes on its own are held still
// (T.pace.scale), so what a tap changes is the tap's own doing. Used by taps.js, motion.js and mobile.js: a new
// screen, sheet or state worth tapping through gets a scene, or the crawlers never see it.

/** Runs in the page: builds and shows scene `name`. Returns a short description. */
export function showScene(name) {
  const {pace, navigator, sheets, tabs, progressDocument, preferencesDocument, normalizeProgress} = T;
  // app waits about 30 minutes long: nothing happens by itself while a scene is open
  pace.scale = 500;
  sheets.open.length = 0;
  // every scene starts from the same player: in Chapter 3 at Welcome to Vice City, nothing done, spoilers hidden
  progressDocument.value = normalizeProgress({storyStepId: 'wtvc'});
  preferencesDocument.value.spoilersShown = false;
  const tab = (tabName, extra = {}) => {
    tabs.current = tabName;
    return {screen: 'tab', tab: tabName, ...extra};
  };
  switch (name) {
    case 'route':
      navigator.resetTo(tab('route'));
      break;
    case 'chapter':
      navigator.resetTo(tab('route'), {screen: 'chapter', chapterKey: '3'});
      break;
    case 'step':
      navigator.resetTo(tab('route'), {screen: 'step', stepId: 'bayside-sweep'});
      break;
    case 'map':
      navigator.resetTo(tab('map'));
      break;
    case 'lists':
      navigator.resetTo(tab('lists'));
      break;
    case 'set':
      navigator.resetTo(tab('lists'), {screen: 'set', setId: 'flamingos'});
      break;
    case 'trophies':
      navigator.resetTo(tab('lists'), {screen: 'trophies'});
      break;
    case 'story':
      navigator.resetTo(tab('story'));
      break;
    case 'chapterDone':
      navigator.resetTo(tab('route'), {screen: 'chapterDone', chapter: 3});
      break;
    case 'settings':
      navigator.resetTo(tab('route'));
      void T.openSettings();
      break;
    case 'search':
      navigator.resetTo(tab('route'));
      void T.openSearch();
      break;
    case 'planner':
      navigator.resetTo(tab('route'));
      void T.openPlanner();
      break;
    case 'missables':
      navigator.resetTo(tab('route'));
      void T.openMissables();
      break;
    default:
      throw new Error('unknown scene ' + name);
  }
  return name;
}

/** every scene the crawlers and the fit test visit */
export const SCENES = [
  'route',
  'chapter',
  'step',
  'map',
  'lists',
  'set',
  'trophies',
  'story',
  'chapterDone',
  'settings',
  'search',
  'planner',
  'missables',
];

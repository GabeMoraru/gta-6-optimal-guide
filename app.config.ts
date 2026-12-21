/* The app's identity, in one place. Read by vite.config.ts (page title, manifest, launch screens), scripts/assets.js
   (icons and launch screens), the Add to Home Screen guide, the service worker's cache name and services/cloud.
   Plain data, erasable TypeScript only: Node imports this file directly (scripts, tests, CI).
   `npm run create-app` rewrites it for a new app; after changing colors, the name or brand/icon.svg run `npm run assets`. */

export interface AppConfig {
  /** full name: the launch screen, the share sheet, the manifest */
  name: string;
  /** under the Home Screen icon: 12 characters at most or iOS truncates it */
  shortName: string;
  /** one sentence: the page description and the manifest */
  description: string;
  /** lowercase letters, digits and dashes: the GitHub repository, the Pages path (/<slug>/), storage keys, caches */
  slug: string;
  /** the slug before a rename, if any: its device saves move to the new keys at startup and its account documents
      are read under the new keys (src/kit/storage.ts) */
  formerSlug?: string;
  /** the screen behind everything from the first paint: the launch screen, the manifest, the html background. The
      status bar draws white text over it (black-translucent), so keep it dark. */
  backgroundColor: string;
  /** the launch screen's name and the accent the theme starts from (src/styles/theme.css reads its own copy) */
  accentColor: string;
  /** Firebase web config (not a secret: firestore.rules decide who reads what). Empty apiKey = no sign-in, saves stay
      on the device. See the enable-backend skill. */
  firebase: {apiKey: string; authDomain: string; projectId: string; appId: string};
}

const config: AppConfig = {
  name: 'Leonida Route',
  shortName: 'Leonida',
  description: 'The optimal, spoiler-safe GTA 6 route: every mission, missable and collectible, in play order.',
  slug: 'leonida-route',
  formerSlug: 'gta-6-optimal-guide',
  backgroundColor: '#0a1214',
  accentColor: '#ffd23f',
  firebase: {
    apiKey: 'AIzaSyAiVxxM2wkcSUbhM2gqe4orGI5g_GBJ2sQ',
    authDomain: 'leonidaroute.fyi',
    projectId: 'leonida-route',
    appId: '1:386458263664:web:59d64a493f5b417ea6d4b5',
  },
};

export default config;

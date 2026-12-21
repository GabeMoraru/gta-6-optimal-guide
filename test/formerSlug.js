// Run with Playwright. After a slug rename (app.config.ts formerSlug, src/kit/storage.ts): saves under the old slug
// move to the new keys before the app reads them, so progress survives; a key already saved under the new slug wins;
// the old keys are gone.
import assert from 'node:assert/strict';
import appConfig from '../app.config.ts';
import open, {launch, newPhonePage} from './support/app.js';

assert.ok(appConfig.formerSlug, 'app.config.ts names a formerSlug (remove this test once it is dropped)');
const SAVED_AT = 1766300000000;

const browser = await launch();
try {
  const page = await newPhonePage(browser);
  await open(page);
  await page.evaluate(
    ({former, current, savedAt}) => {
      localStorage.clear();
      localStorage.setItem(
        `${former}.progress.v1`,
        JSON.stringify({updatedAt: savedAt, value: {lastActiveAt: savedAt}}),
      );
      localStorage.setItem(`${former}.preferences.v1`, JSON.stringify({updatedAt: 1, value: {}}));
      localStorage.setItem(`${current}.preferences.v1`, JSON.stringify({updatedAt: 2, value: {}}));
    },
    {former: appConfig.formerSlug, current: appConfig.slug, savedAt: SAVED_AT},
  );
  await page.reload();
  await page.waitForFunction(() => window.T);

  const after = await page.evaluate(
    ({former, current}) => ({
      lastActiveAt: window.T.progressDocument.value.lastActiveAt,
      formerKeys: Object.keys(localStorage).filter((key) => key.startsWith(former + '.')),
      preferencesUpdatedAt: JSON.parse(localStorage.getItem(`${current}.preferences.v1`)).updatedAt,
    }),
    {former: appConfig.formerSlug, current: appConfig.slug},
  );
  assert.equal(after.lastActiveAt, SAVED_AT, 'progress saved under the old slug is read under the new one');
  assert.deepEqual(after.formerKeys, [], 'no key is left under the old slug');
  assert.equal(after.preferencesUpdatedAt, 2, 'a key already saved under the new slug is kept');
  assert.deepEqual(page.errors, []);
} finally {
  await browser.close();
}

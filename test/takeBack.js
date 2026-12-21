// Run with Playwright. What a tap changed can be taken back where it happened: a ticket stamped on the Route tab (Undo
// under the next ticket) or a step's check (tapped again) also moves "I'm here" back, unless the story has moved on
// since; a restored backup is undone from Settings, and a file that isn't one says so. "Show on map" shows a step the
// map's filters hide. Search's field takes the focus, and closing gives it back.
import assert from 'node:assert/strict';
import open, {launch, newPhonePage, waitForStillness} from './support/app.js';
import {showScene} from './support/scenes.js';

const browser = await launch({webgl: false});
try {
  const page = await newPhonePage(browser);
  await open(page);
  const progress = () =>
    page.evaluate(() => ({
      storyStepId: T.progressDocument.value.storyStepId,
      done: Object.keys(T.progressDocument.value.done),
    }));

  await page.evaluate(showScene, 'route');
  const before = await progress();
  // not the ticket the scene replaced, still tearing off
  await page.locator('.upNext:not([inert]) #markUpNextDone').tap();
  await page.locator('#undoStamp').waitFor();
  const stamped = await progress();
  assert.equal(stamped.done.length, 1);
  assert.notEqual(stamped.storyStepId, before.storyStepId, 'the story moves on');
  await page.locator('#undoStamp').tap();
  assert.deepEqual(await progress(), before, 'Undo takes the mark off and moves the story back');
  await page.locator('#undoStamp').waitFor({state: 'detached'});
  console.log('Passed Undo under the next ticket');

  // Undo while the ticket is still tearing off: it comes back into its place, with what follows below it
  await page.locator('.upNext:not([inert]) #markUpNextDone').tap();
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        const undoOnceShown = () => {
          const undo = document.querySelector('#undoStamp');
          if (!undo) return requestAnimationFrame(undoOnceShown);
          undo.click();
          resolve();
        };
        undoOnceShown();
      }),
  );
  await waitForStillness(page);
  assert.deepEqual(await progress(), before);
  assert.deepEqual(
    await page.evaluate(() => {
      const [ticket, ...others] = document.querySelectorAll('.upNext');
      return {
        otherTickets: others.length,
        stampShows: getComputedStyle(ticket.querySelector('.stamp')).opacity !== '0',
        coversWhatFollows:
          ticket.getBoundingClientRect().bottom > document.querySelector('#openPlanner').getBoundingClientRect().top,
      };
    }),
    {otherTickets: 0, stampShows: false, coversWhatFollows: false},
  );
  console.log('Passed Undo during the tear');

  // two missions in a row, taken back in either order
  const [first, second, third] = await page.evaluate(() => {
    const at = T.STORY_STEPS.findIndex((step) => step.id === T.progressDocument.value.storyStepId);
    return T.STORY_STEPS.slice(at, at + 3).map((step) => step.id);
  });
  const toggle = (stepId) => page.evaluate((id) => void T.toggleStepDone(T.STEP_BY_ID.get(id)), stepId);
  const storyAfter = async (...stepIds) => {
    for (const stepId of stepIds) await toggle(stepId);
    return (await progress()).storyStepId;
  };
  assert.equal(await storyAfter(first, second), third);
  assert.equal(await storyAfter(second), second);
  assert.equal(await storyAfter(first), first, 'taken back one by one, the story goes back one by one');
  assert.equal(await storyAfter(first, second, first), third, 'an earlier mark taken off leaves a later move alone');
  console.log('Passed a mark taken off moves the story back');

  await page.evaluate(showScene, 'settings');
  const replaced = await progress();
  const restore = (text) =>
    page
      .locator('input[type=file]')
      .setInputFiles({name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(text)});
  await restore(
    await page.evaluate(() =>
      JSON.stringify({
        ...JSON.parse(T.backupText()),
        progress: T.normalizeProgress({storyStepId: 'sunset', done: {wtvc: 1, 'naked-gene': 1}}),
      }),
    ),
  );
  await page.locator('#backupResult', {hasText: 'Restored: 2 steps done'}).waitFor();
  assert.equal((await progress()).storyStepId, 'sunset');
  await page.locator('#undoRestore').tap();
  assert.deepEqual(await progress(), replaced, 'Undo brings back what the backup replaced');
  await restore('not a backup');
  await page.locator('.outcome.problem').waitFor();
  assert.deepEqual(await progress(), replaced, 'a file that is no backup changes nothing');
  console.log('Passed a restore undone');

  // Search: its field takes the focus as the sheet opens (the keyboard comes up), and closing gives it back
  await page.evaluate(showScene, 'route');
  await page.locator('#openSearch').focus();
  await page.keyboard.press('Enter');
  await page.locator('[data-sheet=Search] input').first().waitFor();
  await waitForStillness(page);
  const focused = () => page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
  assert.equal(await focused(), await page.locator('[data-sheet=Search] input').first().getAttribute('id'));
  await page.keyboard.press('Escape');
  await page.locator('[role=dialog]').waitFor({state: 'detached'});
  assert.equal(await focused(), 'openSearch');
  console.log('Passed Search takes the focus and gives it back');

  // a done step, with done steps hidden on the map
  await page.evaluate(showScene, 'map');
  await page.evaluate(() => {
    T.progressDocument.value.done['bayside-sweep'] = 1;
    T.preferencesDocument.value.hideDone = true;
    T.showStepOnMap('bayside-sweep');
  });
  await page.locator('#mapStepCard').waitFor({timeout: 5000});
  console.log('Passed Show on map past the filters');
  assert.deepEqual(page.errors, []);
} finally {
  await browser.close();
}

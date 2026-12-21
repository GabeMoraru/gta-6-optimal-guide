// Run in Node: the model is pure (eslint.config.js keeps it so), so its rules are tested without a browser.
// Every src/model/ file imports here as plain Node (no DOM, no runes). Add a case per rule as the model grows.
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {STEPS, STEP_BY_ID, STORY_STEPS, CHAPTERS, stepsOfChapter} from '../src/model/guide.ts';
import {parseMoney} from '../src/model/money.ts';
import {planSession} from '../src/model/planner.ts';
import {normalizePreferences, normalizeProgress, readBackup} from '../src/model/progress.ts';
import {
  FIRST_STORY_STEP,
  isAvailable,
  isClosed,
  isPassed,
  missStateOf,
  nextPointOfNoReturn,
  nextUp,
  storyStepAfterDone,
  urgentMissables,
} from '../src/model/story.ts';
import {maskSpoilers, textRuns, toBullets} from '../src/model/text.ts';

const modelFiles = readdirSync(new URL('../src/model/', import.meta.url)).filter((name) => name.endsWith('.ts'));
for (const name of modelFiles) {
  const exported = await import(new URL('../src/model/' + name, import.meta.url).href);
  // types.ts holds only types: nothing exists at run time
  if (name !== 'types.ts') assert.ok(Object.keys(exported).length, `src/model/${name} exports something`);
}

// ---- the route's shape
assert.equal(new Set(STEPS.map((step) => step.id)).size, STEPS.length, 'step ids are unique');
assert.equal(FIRST_STORY_STEP.id, 'prologue', 'a new player starts at the Prologue');
assert.ok(STEP_BY_ID.has('wtvc'), 'the Mac guide ids survive');
assert.deepEqual(
  CHAPTERS.map((chapter) => chapter.key),
  ['0', '1', '2', '3', '4', '5', '99', 'any'],
  'chapters in story order, then post-game and any time',
);
assert.equal(
  CHAPTERS.reduce((sum, chapter) => sum + stepsOfChapter(chapter).length, 0),
  STEPS.length,
  'every step sits in exactly one chapter',
);
for (let index = 1; index < STORY_STEPS.length; index++)
  assert.ok(STORY_STEPS[index].chapter >= STORY_STEPS[index - 1].chapter, 'story missions run in chapter order');

// ---- the story pointer: the Mac guide's progress.json imports as it was saved
const legacy = readBackup(
  JSON.stringify({done: {'bayside-sweep': true}, storyStepId: 'wtvc', money: {checking: 7000}}),
);
assert.equal(legacy.progress.storyStepId, 'wtvc');
assert.equal(legacy.progress.done['bayside-sweep'], 0, 'a done mark without a time imports as 0');
assert.equal(legacy.progress.money.checking, 7000);
assert.throws(() => readBackup('{"nope": 1}'), /no done steps/);
assert.throws(() => readBackup('not json'), /isn't JSON/);
const garbage = normalizeProgress({done: {'no-such-step': 5}, storyStepId: 'bayside-sweep', found: 'x'});
assert.deepEqual(garbage.done, {}, 'unknown steps are dropped');
assert.equal(garbage.storyStepId, 'prologue', 'a non-story pointer falls back to the first mission');
assert.equal(normalizePreferences({who: 'Z', planner: {minutes: 999}}).planner.minutes, 60);

const inChapter3 = legacy.progress;
assert.equal(nextPointOfNoReturn(inChapter3).id, 'cartel-heist');
assert.ok(isPassed(inChapter3, STEP_BY_ID.get('gone-fishing')), 'earlier chapters are behind the player');
assert.ok(!isPassed(inChapter3, STEP_BY_ID.get('dealers-choice')), 'later missions in the chapter are not');
assert.ok(isClosed(inChapter3, STEP_BY_ID.get('shirley')), "Chapter 1's missables closed at Tourist Trap");
assert.ok(!isAvailable(inChapter3, STEP_BY_ID.get('bayside-sweep')), 'a done step is not available');
assert.equal(nextUp(inChapter3).id, 'wtvc');
assert.ok(
  urgentMissables(inChapter3).every((step) => step.miss && !(step.id in inChapter3.done)),
  'urgent missables are open',
);
assert.equal(missStateOf(inChapter3, STEP_BY_ID.get('bayside-sweep')).kind, 'done');
assert.equal(storyStepAfterDone(inChapter3, STEP_BY_ID.get('wtvc')), 'dealers-choice', 'done moves the pointer on');
assert.equal(storyStepAfterDone(inChapter3, STEP_BY_ID.get('bayside-sweep')), 'wtvc', 'side steps never move it');

// ---- text
assert.deepEqual(toBullets('Go here → then there → done.'), {ordered: true, items: ['Go here', 'Then there', 'Done']});
assert.equal(toBullets('Talk to St. Mary. Then leave.').items.length, 2, 'abbreviations stay in their sentence');
assert.match(maskSpoilers('Try to save Yago (he dies either way).', 'brother'), /\[spoiler\]/);
const runs = textRuns('Keypad code 92665 at the garage.', 'x');
assert.deepEqual(
  runs.filter((run) => run.kind === 'code').map((run) => run.text),
  ['92665'],
);
assert.equal(textRuns('Costs $15000 now.', 'x').filter((run) => run.kind === 'code').length, 0, 'money is no code');

// ---- money and the planner
assert.equal(parseMoney('$75k'), 75000);
assert.equal(parseMoney('1.2m'), 1200000);
assert.equal(parseMoney(''), null);
assert.ok(Number.isNaN(parseMoney('lots')));
const plan = planSession(inChapter3, {minutes: 60, who: 'any', timeOfDay: 'any'}, null);
assert.equal(plan.story?.step.id, 'wtvc', 'the current mission closes the session');
assert.ok(plan.usedMinutes <= plan.budget || plan.regions.length === 0, 'the plan fits the time');
const dayPlan = planSession(inChapter3, {minutes: 120, who: 'any', timeOfDay: 'day'}, null);
assert.ok(
  dayPlan.regions.flatMap((region) => region.items).every((item) => !/night/i.test(item.reasons.join())),
  'a day session plans no night-only stops',
);

console.log(`Passed model: ${modelFiles.length} files import in Node; route, story, text, money and planner rules`);

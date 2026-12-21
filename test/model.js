// Run in Node: the model is pure (eslint.config.js keeps it so), so its rules are tested without a browser.
// Every src/model/ file imports here as plain Node (no DOM, no runes). Add a case per rule as the model grows.
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {STEPS, STEP_BY_ID, STORY_STEPS, CHAPTERS, stepsOfChapter} from '../src/model/guide.ts';
import {COLLECTIBLES, serialOf} from '../src/model/collectibles.ts';
import {SAVINGS_PERKS, parseMoney, savingsTrackFraction} from '../src/model/money.ts';
import {planSession} from '../src/model/planner.ts';
import {normalizePreferences, normalizeProgress, readBackup} from '../src/model/progress.ts';
import {
  FIRST_STORY_STEP,
  isAvailable,
  isClosed,
  isPassed,
  lastFinishedStep,
  missHeadline,
  missStateOf,
  missablesBeforeNextPointOfNoReturn,
  nextPointOfNoReturn,
  nextUp,
  nextUpAfterDone,
  openMissablesBefore,
  storyStepAfterDone,
  urgentMissables,
} from '../src/model/story.ts';
import {maskSpoilers, textRuns, toBullets} from '../src/model/text.ts';
import {wayAheadOf} from '../src/model/wayAhead.ts';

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
assert.equal(normalizePreferences({}).mapFadeOffWayAhead, true, 'an older save fades pins off the way ahead');
assert.equal(normalizePreferences({mapFadeOffWayAhead: false}).mapFadeOffWayAhead, false);

const inChapter3 = legacy.progress;
assert.equal(nextPointOfNoReturn(inChapter3).id, 'cartel-heist');
assert.ok(isPassed(inChapter3, STEP_BY_ID.get('gone-fishing')), 'earlier chapters are behind the player');
assert.ok(!isPassed(inChapter3, STEP_BY_ID.get('dealers-choice')), 'later missions in the chapter are not');
assert.ok(isClosed(inChapter3, STEP_BY_ID.get('shirley')), "Chapter 1's missables closed at Tourist Trap");
assert.ok(!isAvailable(inChapter3, STEP_BY_ID.get('bayside-sweep')), 'a done step is not available');
assert.equal(nextUp(inChapter3).id, 'wtvc');
assert.equal(
  lastFinishedStep({done: {prologue: 5, 'lab-fees': 9, 'gone-fishing': 7}, storyStepId: 'pipework'})?.id,
  'lab-fees',
  'welcome back names the step finished last',
);
assert.equal(lastFinishedStep(inChapter3), null, 'marks without a time name nothing');
assert.ok(
  urgentMissables(inChapter3).every((step) => step.miss && !(step.id in inChapter3.done)),
  'urgent missables are open',
);
assert.equal(missStateOf(inChapter3, STEP_BY_ID.get('bayside-sweep')).kind, 'done');
const cartelHeist = STEP_BY_ID.get('cartel-heist');
assert.deepEqual(
  openMissablesBefore(inChapter3, cartelHeist).map((step) => step.id),
  urgentMissables(inChapter3).map((step) => step.id),
  "the next point of no return's gate lists the urgent missables",
);
assert.deepEqual(openMissablesBefore(inChapter3, STEP_BY_ID.get('wtvc')), [], 'only a point of no return gates');
assert.deepEqual(
  openMissablesBefore({...inChapter3, done: {...inChapter3.done, 'cartel-heist': 1}}, cartelHeist),
  [],
  'a done point of no return gates nothing',
);
// at Sunset, Chapter 3's Naked Gene (it closes at Sunset) is behind the player yet still open: Up next skips it
const atSunset = {done: {}, storyStepId: 'sunset'};
assert.ok(
  openMissablesBefore(atSunset, STEP_BY_ID.get('sunset')).some((step) => step.id === 'naked-gene'),
  'a passed chapter missable still open is gated',
);
assert.ok(
  openMissablesBefore(atSunset, STEP_BY_ID.get('sunset')).every(
    (step) => step.id !== 'sunset' && step.id !== 'pre-heist',
  ),
  'neither the point of no return itself nor a closed missable is gated',
);
assert.equal(storyStepAfterDone(inChapter3, STEP_BY_ID.get('wtvc')), 'dealers-choice', 'done moves the pointer on');
assert.equal(storyStepAfterDone(inChapter3, STEP_BY_ID.get('bayside-sweep')), 'wtvc', 'side steps never move it');
assert.notEqual(nextUpAfterDone(inChapter3, STEP_BY_ID.get('wtvc'))?.id, 'wtvc', 'Done hands over to the next ticket');
assert.equal(inChapter3.storyStepId, 'wtvc', 'nextUpAfterDone leaves the saved progress alone');
assert.equal(
  missHeadline({miss: "TIMED. Can't be re-triggered once the message expires."}),
  "Can't be re-triggered once the message expires.",
  'a missable headline skips a bare TIMED.',
);

// ---- collectibles: a name that only repeats its set reads as a serial; a real name stays
const collectibleNamed = (name) => COLLECTIBLES.find((item) => item.name === name);
assert.equal(serialOf(collectibleNamed('Cocaine Flamingo 01')), '01');
assert.equal(serialOf(collectibleNamed('Burg Facility 3')), null);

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
assert.equal(savingsTrackFraction(null), 0);
assert.equal(savingsTrackFraction(5000), 1 / SAVINGS_PERKS.length, 'the first perk is the first equal step');
assert.equal(savingsTrackFraction(7500), 1.5 / SAVINGS_PERKS.length, 'between perks the track fills in proportion');
assert.equal(savingsTrackFraction(9e6), 1);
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
const prologuePlan = planSession(normalizeProgress({}), {minutes: 120, who: 'any', timeOfDay: 'any'}, null);
assert.equal(prologuePlan.story?.step.id, 'prologue', 'the Prologue plans its own mission');
assert.deepEqual(prologuePlan.regions, [], 'nothing but the story is suggested while Lucia is in prison');
const goneFishingPlan = planSession(
  normalizeProgress({done: {prologue: 1}, storyStepId: 'gone-fishing'}),
  {minutes: 120, who: 'any', timeOfDay: 'any'},
  null,
);
assert.ok(goneFishingPlan.regions.length, 'free roam opens side suggestions from Gone Fishing on');

// ---- the Map's way ahead: from Up next to the chapter's point of no return, never past it
const wayAtWtvc = wayAheadOf(normalizeProgress({storyStepId: 'wtvc'}));
assert.equal(wayAtWtvc.steps[0]?.id, 'wtvc', 'the way starts at Up next');
assert.equal(wayAtWtvc.pointOfNoReturn?.id, 'cartel-heist', "Chapter 3's way stops at the Cartel Heist");
assert.equal(wayAtWtvc.steps.at(-1)?.id, 'cartel-heist', 'nothing after the point of no return is on the way');
assert.ok(
  wayAtWtvc.steps.every(
    (step, index) => step.chapter === 3 && (!index || step.index > wayAtWtvc.steps[index - 1].index),
  ),
  'the way stays in the chapter, in play order',
);
const wayWithDone = wayAheadOf(normalizeProgress({storyStepId: 'wtvc', done: {'bayside-sweep': 1}}));
assert.ok(!wayWithDone.steps.some((step) => step.id === 'bayside-sweep'), 'done steps leave the way');

// the celebration hands off to Up next: after the Prologue, Gone Fishing and the missables before Tourist Trap
const afterPrologue = {
  done: {prologue: 1},
  storyStepId: storyStepAfterDone({done: {}, storyStepId: 'prologue'}, STEP_BY_ID.get('prologue')),
};
assert.equal(nextUp(afterPrologue)?.id, 'gone-fishing');
assert.match(missablesBeforeNextPointOfNoReturn(afterPrologue), /^\d+ missables before Tourist Trap$/);
assert.equal(
  missablesBeforeNextPointOfNoReturn(afterPrologue),
  urgentMissables(afterPrologue).length + ' missables before Tourist Trap',
);
const pastEveryPointOfNoReturn = {done: {}, storyStepId: STORY_STEPS.at(-1).id};
assert.equal(nextPointOfNoReturn(pastEveryPointOfNoReturn), null);
assert.equal(missablesBeforeNextPointOfNoReturn(pastEveryPointOfNoReturn), '', 'no point of no return ahead: no line');

// the poster's tiles cover it exactly once over (plus the 1 px overlap), and a crop finds only the tiles under it
const {POSTER_TILES, POSTER_WIDTH, POSTER_HEIGHT, posterTilesIn} = await import('../src/model/map.ts');
assert.equal(
  POSTER_TILES.reduce(
    (sum, tile) =>
      sum +
      (tile.width - (tile.left + tile.width < POSTER_WIDTH ? 1 : 0)) *
        (tile.height - (tile.top + tile.height < POSTER_HEIGHT ? 1 : 0)),
    0,
  ),
  POSTER_WIDTH * POSTER_HEIGHT,
  'the poster tiles cover the poster without gaps',
);
assert.ok(
  POSTER_TILES.every((tile) => tile.left + tile.width <= POSTER_WIDTH && tile.top + tile.height <= POSTER_HEIGHT),
);
assert.deepEqual(
  posterTilesIn(10, 10, 20, 20).map((tile) => [tile.column, tile.row]),
  [[0, 0]],
);
assert.equal(posterTilesIn(0, 0, POSTER_WIDTH, POSTER_HEIGHT).length, POSTER_TILES.length);

console.log(
  `Passed model: ${modelFiles.length} files import in Node; route, story, text, money, planner and way-ahead rules`,
);

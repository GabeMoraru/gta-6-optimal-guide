<!-- "I have an hour as Lucia": three quiet controls, then numbered stops by region (each step with its time and why),
     the current story mission last, and what was left out. The plan is a snapshot: it changes when a control does,
     never under the player's thumb while they tick stops off. -->
<script lang="ts">
  import {openStep, showTab} from '../../app/navigation.svelte.ts';
  import {currentStoryStep, preferencesDocument, progressDocument} from '../../app/progress.svelte.ts';
  import {haptic} from '../../kit/haptics.ts';
  import type {SheetProps} from '../../kit/sheets.svelte.ts';
  import {rise} from '../../kit/transitions.ts';
  import {WHO_LABEL, shortTitle, stepById, type Step} from '../../model/guide.ts';
  import {MONEY_GATES} from '../../model/money.ts';
  import {PLANNER_MINUTES, planSession, type PlannedStep, type PlannerChoice} from '../../model/planner.ts';
  import {isAvailable} from '../../model/story.ts';
  import SheetStepList from '../parts/sheets/SheetStepList.svelte';
  import {radioGroupKeys} from '../parts/radioGroupKeys.ts';

  let {close}: SheetProps = $props();

  const preferences = $derived(preferencesDocument.value);
  const makePlan = () =>
    planSession(progressDocument.value, preferencesDocument.value.planner, progressDocument.value.money.checking);
  let plan = $state.raw(makePlan());

  const CONTROLS = [
    {key: 'minutes', label: 'Time', options: PLANNER_MINUTES},
    {
      key: 'who',
      label: 'Playing as',
      options: [
        ['any', WHO_LABEL.any],
        ['J', WHO_LABEL.J],
        ['L', WHO_LABEL.L],
      ],
    },
    {
      key: 'timeOfDay',
      label: 'In game',
      options: [
        ['any', 'Any time'],
        ['day', 'Day'],
        ['night', 'Night'],
      ],
    },
  ] as const;
  function choose(key: keyof PlannerChoice, value: string | number) {
    if (preferences.planner[key] === value) return;
    (preferences.planner as Record<keyof PlannerChoice, string | number>)[key] = value;
    plan = makePlan();
    haptic();
  }

  const plannedById = $derived(
    new Map(
      [...plan.regions.flatMap((region) => region.items), ...(plan.story ? [plan.story] : [])].map((item) => [
        item.step.id,
        item,
      ]),
    ),
  );
  /** "~20 min", then each reason: the pieces a detail line wraps between, never inside */
  function detailPiecesOf(step: Step) {
    const item = plannedById.get(step.id);
    const pieces = item ? [`~${item.minutes} min`, ...item.reasons] : [];
    return pieces.map((piece, index) => (index < pieces.length - 1 ? piece + ' ·' : piece));
  }
  const stepsOf = (items: PlannedStep[]) => items.map((item) => item.step);
  const nightBlocked = $derived(plan.blocked.filter((blocked) => blocked.night));
  const moneyBlocked = $derived(plan.blocked.filter((blocked) => !blocked.night));
  const askForBalances = $derived(
    progressDocument.value.money.checking == null &&
      MONEY_GATES.some((gate) => isAvailable(progressDocument.value, stepById(gate.stepId))),
  );

  function openBlockedStep(step: Step) {
    close();
    openStep(step.id);
  }
</script>

{#snippet minutesAndReasons(step: Step)}
  {#each detailPiecesOf(step) as piece, index (index)}
    <span class="piece">{piece}</span>
  {/each}
{/snippet}

<!-- one blocked step per line, each its own 44px link: a run of inline links wrapped into tall gaps -->
{#snippet blockedList(label: string, list: typeof plan.blocked)}
  <li>
    {label}
    <ul class="blocked">
      {#each list as blocked (blocked.step.id)}
        <li>
          <button class="linkButton" onclick={() => openBlockedStep(blocked.step)}>{shortTitle(blocked.step)}</button>
          <span class="why">{blocked.why.replace(/^Night only \(|\)$/g, '')}</span>
        </li>
      {/each}
    </ul>
  </li>
{/snippet}

<div class="controls">
  {#each CONTROLS as control (control.key)}
    <span class="controlLabel" id="plannerLabel-{control.key}">{control.label}</span>
    <div class="segmented" role="radiogroup" {@attach radioGroupKeys} aria-labelledby="plannerLabel-{control.key}">
      {#each control.options as [value, label] (value)}
        <button
          role="radio"
          id="planner-{control.key}-{value}"
          aria-checked={preferences.planner[control.key] === value}
          onclick={() => choose(control.key, value)}
        >
          {label}
        </button>
      {/each}
    </div>
  {/each}
</div>

{#key plan}
  <div in:rise={{y: 12, duration: 300}}>
    <p class="from">
      From {#key currentStoryStep().id}<strong class="current" in:rise={{y: 4}}>
          {shortTitle(currentStoryStep())}
        </strong>{/key} · {plan.candidateCount}
      {plan.candidateCount === 1 ? 'step' : 'steps'} open
    </p>
    {#if plan.regions.length || plan.story}
      <h3 class="sectionLabel">Suggested<span class="count">~{plan.usedMinutes} of {plan.budget} min</span></h3>
      <ol class="stops">
        {#each plan.regions as region, index (region.name)}
          <li>
            <h4 class="stop"><span class="numeral serial">{index + 1}</span>{region.name}</h4>
            <SheetStepList steps={stepsOf(region.items)} {close} detail={minutesAndReasons} />
          </li>
        {/each}
        {#if plan.story}
          <li>
            <h4 class="stop">
              <span class="numeral serial">{plan.regions.length + 1}</span>Then the story<span class="region">
                {plan.story.region}
              </span>
            </h4>
            <SheetStepList steps={[plan.story.step]} {close} detail={minutesAndReasons} />
          </li>
        {/if}
      </ol>
    {:else}
      <p class="empty">Nothing open matches. Try “{WHO_LABEL.any}” or “Any time”.</p>
    {/if}

    {#if nightBlocked.length || moneyBlocked.length || askForBalances}
      <h3 class="sectionLabel">Not in this plan</h3>
      <ul class="bullets">
        {#if nightBlocked.length}{@render blockedList('Night only', nightBlocked)}{/if}
        {#if moneyBlocked.length}{@render blockedList('Can’t pay yet', moneyBlocked)}{/if}
        {#if askForBalances}
          <li>
            Enter your balances under <button
              class="linkButton"
              id="plannerOpenMoney"
              onclick={() => {
                close();
                showTab('story');
              }}
            >
              Story › Money
            </button> to check fees.
          </li>
        {/if}
      </ul>
    {/if}
    <ul class="bullets fine">
      {#if plan.regions.length}<li>Between stops: scan WAiNK targets, flamingos and cards.</li>{/if}
      <li>Order: timed and closing missables, then payable fees, then valuable stops close together.</li>
      <li>Times are rough: story ~30 min, side ~20, phone ~2.</li>
    </ul>
  </div>
{/key}

<style>
  /* the mission the plan starts from rises in when it changes (a step marked done below) */
  .current {
    display: inline-block;
  }
  .from {
    margin: var(--space-4) 0 0;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .from strong {
    color: var(--color-text);
  }
  .controls {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: var(--space-2) var(--space-3);
  }
  .controlLabel {
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .controls .segmented button {
    min-height: var(--tap-min);
  }
  .stops {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: var(--space-4);
  }
  .stop {
    display: flex;
    align-items: baseline;
    gap: var(--space-2);
    margin: 0 0 var(--space-2);
    font: var(--font-headline);
  }
  .numeral {
    font: var(--font-title);
    color: var(--color-accent);
  }
  .region {
    margin-left: auto;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .empty {
    margin: var(--space-5) 0;
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  /* a detail line wraps between its pieces ("~20 min ·", "Night: 9 PM–4 AM"), never inside one */
  .piece {
    display: inline-block;
    /* the word space Svelte trims between each block's spans */
    margin-right: 0.3em;
  }
  .blocked {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .blocked li {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: var(--space-2);
  }
  .blocked .linkButton {
    text-align: left;
  }
  .why {
    color: var(--color-text-muted);
  }
  .fine {
    gap: var(--space-1);
    margin: var(--space-4) 0 0;
    color: var(--color-text-muted);
  }
  .fine > li {
    font: var(--font-footnote);
  }
</style>

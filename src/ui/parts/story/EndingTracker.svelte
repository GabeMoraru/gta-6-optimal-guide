<!-- The best ending: what decides it (Family Savings tracked live against $2M, the rest as guidance), how each ending
     plays out under foil, and the points of no return with what each one takes away. -->
<script lang="ts">
  import {openStep} from '../../../app/navigation.svelte.ts';
  import {currentStoryStep, progressDocument} from '../../../app/progress.svelte.ts';
  import {pulse, reveal as revealList} from '../../../kit/transitions.ts';
  import {pointsOfNoReturnFor} from '../../../model/endings.ts';
  import {shortTitle} from '../../../model/guide.ts';
  import {BEST_ENDING_SAVINGS, formatMoney, formatMoneyShort} from '../../../model/money.ts';
  import {ENDINGS} from '../../../model/storyArc.ts';
  import {toBullets} from '../../../model/text.ts';
  import Foil from '../Foil.svelte';
  import Icon from '../Icon.svelte';
  import Rich from '../Rich.svelte';

  let {onEditMoney}: {onEditMoney: () => void} = $props();

  const savings = $derived(progressDocument.value.money.savings);
  const savingsReached = $derived((savings ?? 0) >= BEST_ENDING_SAVINGS);
  const SAVINGS_RULE = /family savings/i;
  const savingsNote = ENDINGS.decidedBy.find((rule) => SAVINGS_RULE.test(rule)) ?? '';
  const otherRules = ENDINGS.decidedBy.filter((rule) => rule !== savingsNote);
  // rules that name the finale's choices are story outcomes until the player reaches the last chapter
  const FINALE_CHOICE = /m[ée]ndez|end of the road|swim for it|exits? the car/i;
  const LAST_CHAPTER = 5;
  const finaleReached = $derived((currentStoryStep().chapter ?? 0) >= LAST_CHAPTER);
  const points = $derived(pointsOfNoReturnFor(progressDocument.value));
  const STATE_TAG = {passed: 'Passed', next: 'Next', ahead: ''} as const;
</script>

<h2 class="sectionLabel">Best ending needs</h2>
<article class="ticket needs">
  <div class={['savings', savingsReached && 'reached']}>
    <div class="savingsTop">
      <span class="what">Family Savings</span>
      <span class="amount serial" {@attach pulse(savings)}>
        {#if savings == null}<span class="unset">Not set</span>{:else}{formatMoneyShort(savings)}{/if}<span class="of">
          &nbsp;/&nbsp;{formatMoneyShort(BEST_ENDING_SAVINGS)}
        </span>
      </span>
    </div>
    <div
      class="meter"
      style:--fraction={Math.min(1, (savings ?? 0) / BEST_ENDING_SAVINGS)}
      style:--meter-ink="var(--color-money)"
    >
      <span></span>
    </div>
    <p class="note">
      {#if savingsReached}
        {formatMoney(savings ?? 0)} banked: enough.
      {:else if savings == null}
        <button class="linkButton" onclick={onEditMoney}>Enter your balance</button> to track it.
      {:else}
        {formatMoney(BEST_ENDING_SAVINGS - savings)} to go.
        <button class="linkButton" onclick={onEditMoney}>Update</button>
      {/if}
    </p>
    {#if savingsNote}<p class="source"><Rich text={savingsNote} ownerId="ending" /></p>{/if}
  </div>
  <div class="perforation" aria-hidden="true"></div>
  <ul class="bullets rules" {@attach revealList}>
    {#each otherRules as rule (rule)}
      <li>
        {#if !finaleReached && FINALE_CHOICE.test(rule)}<Foil text={rule} spoilerKey="endings" />{:else}<Rich
            text={rule}
            ownerId="ending"
          />{/if}
      </li>
    {/each}
  </ul>
</article>

<h2 class="sectionLabel">How each ending plays out</h2>
<p class="summary">{ENDINGS.summary}</p>
<ul class="bullets outcomes">
  {#each toBullets(ENDINGS.spoiler).items as line, index (index)}
    <li><Foil text={line} spoilerKey="endings" /></li>
  {/each}
</ul>

<h2 class="sectionLabel">
  Points of no return<span class="count">
    {points.filter((point) => point.state === 'passed').length}/{points.length}
  </span>
</h2>
<ol class="bullets points">
  {#each points as point (point.beforeMission)}
    <li class={point.state}>
      <span class="pointTop">
        {#if point.step}
          <button class="mission" onclick={() => openStep(point.step!.id)}>
            {shortTitle(point.step)}<Icon name="chevron" />
          </button>
        {:else}
          <strong class="missionText">{point.beforeMission}</strong>
        {/if}
        {#if STATE_TAG[point.state]}
          <span class={['tag', point.state === 'passed' ? 'done' : 'soon']}>{STATE_TAG[point.state]}</span>
        {/if}
      </span>
      {#if point.whereNote}<span class="where">{point.whereNote}</span>{/if}
      <span class="lose"><Rich text={point.whatYouLose} ownerId="ponr" /></span>
    </li>
  {/each}
</ol>

<style>
  .unset {
    color: var(--color-text-muted);
  }
  .summary {
    margin: 0 0 var(--space-2);
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .needs {
    padding: 0;
  }
  .savings {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-4);
  }
  .savingsTop {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--space-3);
  }
  .what {
    font: var(--font-headline);
  }
  .amount {
    display: inline-block;
    font-size: 24px;
    color: var(--color-money);
  }
  .of {
    font-size: 15px;
    color: var(--color-text-faint);
  }
  .reached .what::after {
    content: ' ✓';
    color: var(--color-success);
  }
  .note,
  .source {
    margin: 0;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .source {
    color: var(--color-text-faint);
  }
  .note .linkButton {
    min-height: 0;
    font-weight: 600;
  }
  .perforation {
    margin: 0;
  }
  .rules {
    padding: var(--space-4);
  }
  .outcomes > li::before {
    background: var(--foil-mid);
  }
  .points {
    gap: var(--space-4);
  }
  .points > li {
    display: grid;
    gap: 2px;
  }
  .points > li.next::before {
    background: var(--color-missable);
  }
  .points > li.passed {
    opacity: 0.55;
  }
  .points > li.passed::before {
    background: var(--color-success);
  }
  .pointTop {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-height: 24px;
  }
  .mission {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 44px;
    margin: -10px 0;
    padding: 0;
    border: 0;
    background: none;
    font: var(--font-headline);
    color: var(--color-text);
    text-align: left;
  }
  .mission :global(svg) {
    width: 14px;
    height: 14px;
    color: var(--color-text-faint);
  }
  .missionText {
    font: var(--font-headline);
  }
  .where {
    font: var(--font-caption);
    color: var(--color-text-faint);
  }
  .lose {
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
</style>

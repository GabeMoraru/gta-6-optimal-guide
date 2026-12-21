<!-- What becomes missable and when, in coral: the most important thing on a step after its title. The state line says
     where the player stands (done, past it, grab it now, or which mission closes it and how far away that is). -->
<script lang="ts">
  import {openStep} from '../../../app/navigation.svelte.ts';
  import {progressDocument} from '../../../app/progress.svelte.ts';
  import {isTimed, shortTitle, type Step} from '../../../model/guide.ts';
  import {rise} from '../../../kit/transitions.ts';
  import {missStateOf} from '../../../model/story.ts';
  import {maskSpoilers} from '../../../model/text.ts';
  import Icon from '../Icon.svelte';
  import Rich from '../Rich.svelte';

  let {step}: {step: Step} = $props();
  const miss = $derived(missStateOf(progressDocument.value, step));
  const urgent = $derived(miss?.kind === 'closes' && miss.soon);
</script>

{#if miss && step.miss}
  <aside class={['missCallout', miss.kind, urgent && 'urgent']} aria-label="Missable">
    <p class="heading">
      <Icon name={isTimed(step) ? 'clock' : 'warning'} />
      {isTimed(step) ? 'Timed · missable' : 'Missable'}
      {#if urgent}<span class="soon">Before the next point of no return</span>{/if}
    </p>
    <p class="text"><Rich text={step.miss} ownerId={step.id} /></p>
    {#if miss.kind === 'done'}
      <p in:rise={{y: 6}} class="state"><Icon name="check" />Done: nothing to worry about.</p>
    {:else if miss.kind === 'missed'}
      <p in:rise={{y: 6}} class="state">
        You're past {maskSpoilers(shortTitle(miss.closer), miss.closer.id)}: this has probably closed.
      </p>
    {:else if miss.kind === 'this-mission'}
      <p in:rise={{y: 6}} class="state strong">Grab it during this mission.</p>
    {:else if miss.kind === 'closes'}
      <button in:rise={{y: 6}} class="closer" onclick={() => openStep(miss.closer.id)}>
        <span class="closesAt">Closes at</span>
        <span class="closerTitle">{maskSpoilers(shortTitle(miss.closer), miss.closer.id)}</span>
        <span class="distance serial">
          {miss.storyStepsAway
            ? `${miss.storyStepsAway} story mission${miss.storyStepsAway > 1 ? 's' : ''} away`
            : "that's your current mission"}
        </span>
        <Icon name="chevron" />
      </button>
    {/if}
  </aside>
{/if}

<style>
  .missCallout {
    --callout-ink: var(--color-missable);
    margin-top: var(--space-4);
    padding: var(--space-3) var(--space-4) var(--space-4);
    border-radius: var(--radius-large);
    background: color-mix(in srgb, var(--callout-ink) 11%, var(--color-surface));
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--callout-ink) 55%, transparent);
    transition:
      background-color var(--duration-base) var(--ease-out),
      box-shadow var(--duration-base) var(--ease-out);
  }
  .missCallout.urgent {
    background: color-mix(in srgb, var(--callout-ink) 20%, var(--color-surface));
    box-shadow: inset 0 0 0 2px var(--callout-ink);
  }
  .missCallout.done {
    --callout-ink: var(--color-success);
  }
  .missCallout.missed {
    --callout-ink: var(--color-text-faint);
  }
  .heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 0 0 var(--space-2);
    font: 800 15px/1 var(--font-family-display);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--callout-ink);
  }
  .missed .heading {
    color: var(--color-text-muted);
  }
  .heading :global(svg) {
    width: 18px;
    height: 18px;
  }
  .soon {
    margin-left: auto;
    font: var(--font-caption);
    letter-spacing: 0;
    text-transform: none;
  }
  .text {
    margin: 0;
    font: var(--font-callout);
    line-height: 1.45;
    color: var(--color-text);
  }
  .state {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: var(--space-2) 0 0;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .state.strong {
    font-weight: 650;
    color: var(--callout-ink);
  }
  .state :global(svg) {
    width: 16px;
    height: 16px;
    color: var(--color-success);
  }
  .closer {
    display: grid;
    grid-template-columns: 1fr auto;
    align-items: center;
    column-gap: var(--space-2);
    width: 100%;
    min-height: 52px;
    margin-top: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border: 0;
    border-radius: var(--radius-medium);
    background: color-mix(in srgb, var(--color-background) 45%, transparent);
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .closer:active {
    background: color-mix(in srgb, var(--color-background) 70%, transparent);
  }
  .closesAt {
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .closerTitle {
    grid-column: 1;
    font: var(--font-headline);
    color: var(--color-text);
  }
  .distance {
    grid-column: 1;
    margin-top: 2px;
    font-size: 13px;
    color: var(--callout-ink);
  }
  .closer :global(svg) {
    grid-column: 2;
    grid-row: 1 / span 3;
    width: 16px;
    height: 16px;
    color: var(--color-text-faint);
  }
</style>

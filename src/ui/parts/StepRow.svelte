<!-- One step in a list: a done check, then the title (opens the step) with who plays it and its missable state.
     Fixed furniture: every row keeps the same columns; only the current story mission is printed in full ink. -->
<script lang="ts">
  import {currentStoryStep, isStepDone, progressDocument, toggleStepDone} from '../../app/progress.svelte.ts';
  import {popIn, popOut, pulse} from '../../kit/transitions.ts';
  import {WHO_CHIP, isTimed, type Step} from '../../model/guide.ts';
  import {missStateOf} from '../../model/story.ts';
  import Icon from './Icon.svelte';
  import Rich from './Rich.svelte';
  import {openStepFromTitle} from './transitionNames.ts';

  let {
    step,
    morph = true,
    number,
    showMissableTag = true,
  }: {
    step: Step;
    morph?: boolean;
    number?: number;
    /** off where the list itself is the missables (the Missables sheet): the tag would only repeat it */
    showMissableTag?: boolean;
  } = $props();
  const done = $derived(isStepDone(step.id));
  const here = $derived(currentStoryStep().id === step.id);
  const miss = $derived(missStateOf(progressDocument.value, step));
</script>

<div class={['stepRow', done && 'done', here && 'here']} data-step={step.id}>
  <button
    class="check"
    aria-label={done ? 'Mark not done' : 'Mark done'}
    aria-pressed={done}
    onclick={() => toggleStepDone(step)}
  >
    <span class="box" {@attach pulse(done)}><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
  </button>
  <button
    class="open"
    onclick={(event) => openStepFromTitle(morph ? event.currentTarget.querySelector('.title') : null, step.id)}
  >
    <span class="title">
      {#if number != null}<span class="serial number">{String(number).padStart(2, '0')}</span>{/if}<Rich
        text={step.t}
        ownerId={step.id}
        emphasis={false}
      />
    </span>
    <span class="meta">
      <span class={['who', step.who]}>{WHO_CHIP[step.who]}</span>
      {#if here}<span class="tag hereTag" in:popIn out:popOut>You are here</span>{/if}
      {#if miss?.kind === 'missed'}<span class="tag">Missed</span>
      {:else if showMissableTag && miss && miss.kind !== 'done'}
        <span class={['tag', 'missable', miss.kind === 'this-mission' && 'urgent']}>
          <Icon name={isTimed(step) ? 'clock' : 'warning'} />{isTimed(step) ? 'Timed' : 'Missable'}
        </span>
      {/if}
      {#if step.unv}<span class="tag">Unverified</span>{/if}
    </span>
  </button>
  <span class="chevron" aria-hidden="true"><Icon name="chevron" /></span>
</div>

<style>
  .stepRow {
    display: flex;
    align-items: center;
    min-height: 64px;
    padding-left: var(--space-1);
    transition: opacity var(--duration-base) var(--ease-out);
  }
  .open {
    flex: 1;
    min-width: 0;
    min-height: 60px;
    display: grid;
    align-content: center;
    gap: 5px;
    padding: var(--space-2) 0;
    border: 0;
    background: transparent;
    text-align: left;
  }
  .title {
    justify-self: start;
    font: var(--font-headline);
    color: var(--color-text-muted);
    transition: color var(--duration-base) var(--ease-out);
  }
  .here .title {
    color: var(--color-text);
  }
  .number {
    margin-right: 8px;
    color: var(--color-text-faint);
  }
  .done .title {
    color: var(--color-text-faint);
    text-decoration: line-through;
    text-decoration-color: color-mix(in srgb, var(--color-success) 60%, transparent);
    text-decoration-thickness: 2px;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
  }
  .who {
    transition: opacity var(--duration-base) var(--ease-out);
  }
  .done .who {
    opacity: 0.5;
  }
  .hereTag {
    color: var(--color-on-accent);
    background: var(--color-accent);
    box-shadow: none;
  }
  .chevron {
    display: grid;
    padding: 0 var(--space-3) 0 var(--space-1);
    color: var(--color-text-faint);
  }
  .chevron :global(svg) {
    width: 16px;
    height: 16px;
  }
  .open:active .title {
    color: var(--color-accent);
  }
</style>

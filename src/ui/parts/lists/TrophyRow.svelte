<!-- One trophy: an earned check, then its name in tier ink, hidden/missable badges, the description (a hidden trophy's
     whole description stays under foil), the route steps that earn it as chips (✓ when done; tap opens the step), and
     the tip. -->
<script lang="ts">
  import {openStep} from '../../../app/navigation.svelte.ts';
  import {isStepDone, progressDocument, toggleTrophy} from '../../../app/progress.svelte.ts';
  import {pulse} from '../../../kit/transitions.ts';
  import {shortTitle, STEP_BY_ID} from '../../../model/guide.ts';
  import {maskSpoilers} from '../../../model/text.ts';
  import type {Trophy} from '../../../model/types.ts';
  import Foil from '../Foil.svelte';
  import Icon from '../Icon.svelte';
  import Rich from '../Rich.svelte';
  import {TIER_INK} from './tierInk.ts';

  let {trophy}: {trophy: Trophy} = $props();
  const earned = $derived(!!progressDocument.value.trophies[trophy.id]);
  const steps = $derived(trophy.steps.flatMap((stepId) => STEP_BY_ID.get(stepId) ?? []));
</script>

<div class={['trophy', earned && 'earned']} data-trophy={trophy.id} style:--tier-ink={TIER_INK[trophy.tier]}>
  <button
    class="check"
    aria-label={earned ? `Mark ${trophy.name} not earned` : `Mark ${trophy.name} earned`}
    aria-pressed={earned}
    onclick={() => toggleTrophy(trophy.id)}
  >
    <span class="box" {@attach pulse(earned)}><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg></span>
  </button>
  <div class="body">
    <p class="name">
      <span class="title"><Icon name="trophy" /><Rich text={trophy.name} ownerId={trophy.id} emphasis={false} /></span>
      {#if trophy.missable}<span class="tag missable"><Icon name="warning" />Missable</span>{/if}
      {#if trophy.hidden}<span class="tag">Hidden</span>{/if}
    </p>
    {#if trophy.desc}
      <p class="desc">
        {#if trophy.hidden}<Foil text={trophy.desc} spoilerKey="trophy:{trophy.id}" />{:else}<Rich
            text={trophy.desc}
            ownerId={trophy.id}
          />{/if}
      </p>
    {/if}
    {#if steps.length}
      <div class="steps">
        {#each steps as step (step.id)}
          <button class={['chip', isStepDone(step.id) && 'done']} onclick={() => openStep(step.id)}>
            {#if isStepDone(step.id)}<Icon name="check" />{/if}<span class="chipTitle">
              {maskSpoilers(shortTitle(step), step.id)}
            </span>
          </button>
        {/each}
      </div>
    {/if}
    {#if trophy.tip}<p class="tip"><Rich text={trophy.tip} ownerId={trophy.id} /></p>{/if}
  </div>
</div>

<style>
  .trophy {
    display: flex;
    align-items: flex-start;
    padding: var(--space-2) var(--space-4) var(--space-3) var(--space-1);
  }
  .body {
    flex: 1;
    min-width: 0;
    display: grid;
    /* the column never grows to a long chip's text: the chip ellipsizes instead */
    grid-template-columns: minmax(0, 1fr);
    gap: var(--space-2);
    padding-top: 10px;
  }
  .name {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 0;
    font: var(--font-headline);
    color: var(--color-text);
    transition: color var(--duration-base) var(--ease-out);
  }
  .title {
    text-wrap: balance;
  }
  /* the cup rides the title's first line: a long name wraps under it instead of leaving it alone on a line */
  .title > :global(svg) {
    display: inline;
    width: 18px;
    height: 18px;
    margin-right: 6px;
    vertical-align: -3px;
    color: var(--tier-ink);
  }
  .earned .name,
  .earned .desc {
    color: var(--color-text-muted);
  }
  .earned .title > :global(svg) {
    fill: var(--tier-ink);
  }
  .desc,
  .tip {
    margin: 0;
    font: var(--font-callout);
    color: var(--color-text);
    transition: color var(--duration-base) var(--ease-out);
  }
  .tip {
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  /* chips keep a 44px tap but print 32px tall, so a trophy with many steps stays a compact cloud */
  .steps {
    display: flex;
    flex-wrap: wrap;
    gap: 0 var(--space-2);
    margin: calc(var(--space-1) * -1) 0;
  }
  .chip {
    position: relative;
    isolation: isolate;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    min-height: var(--tap-min);
    padding: 0 var(--space-3);
    border: 0;
    font: var(--font-footnote);
    font-weight: 600;
    color: var(--color-text);
    background: transparent;
    transition: color var(--duration-base) var(--ease-out);
  }
  .chip::before {
    content: '';
    position: absolute;
    inset: 6px 0;
    z-index: -1;
    border-radius: var(--radius-small);
    background: var(--color-surface-raised);
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .chip:active::before {
    background: var(--color-surface-pressed);
  }
  .chip.done {
    color: var(--color-success);
  }
  .chip :global(svg) {
    width: 14px;
    height: 14px;
    stroke-width: 3;
  }
  .chipTitle {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>

<!-- The step screen's one main action, pinned in the thumb zone. On the step that is up next it reads "Done | No. 004
     LAB FEES": one tap stamps this ticket DONE and hands over to the next one (its title flies up into the next screen's
     title). On any other step it marks done and stays; on a done step it shows the stamp and marks it not done again.
     The toast's Undo also steps back to this screen. On a point of no return with missables still open it is no tap:
     the thumb tears the stub off (TearStrip), then the same stamp and hand-over follow. -->
<script lang="ts">
  import {tick} from 'svelte';
  import {fade} from 'svelte/transition';
  import {navigator} from '../../../app/navigation.svelte.ts';
  import {currentStoryStep, progressDocument, setStepDone} from '../../../app/progress.svelte.ts';
  import {shortTitle, type Step} from '../../../model/guide.ts';
  import {nextUp, nextUpAfterDone, openMissablesBefore} from '../../../model/story.ts';
  import {maskSpoilers} from '../../../model/text.ts';
  import {popIn, popOut, pulse} from '../../../kit/transitions.ts';
  import Icon from '../Icon.svelte';
  import TearStrip from '../TearStrip.svelte';
  import {stampLands} from '../stampLands.ts';
  import {openStepFromTitle} from '../transitionNames.ts';

  let {step}: {step: Step} = $props();
  const done = $derived(step.id in progressDocument.value.done);
  const stillOpenBefore = $derived(openMissablesBefore(progressDocument.value, step).length);
  const isUpNext = $derived(nextUp(progressDocument.value) === step || currentStoryStep() === step);
  // held while the stamp lands: marking done changes what is up next, and the bar must still show where it is going
  let handingOverTo: Step | null = $state(null);
  const handOffStep = $derived(
    handingOverTo ?? (!done && isUpNext ? nextUpAfterDone(progressDocument.value, step) : null),
  );
  const serialOf = (each: Step) => 'No. ' + String(each.index + 1).padStart(3, '0');
  let doneButton: HTMLButtonElement | undefined = $state();
  // a second tap while the stamp is still landing must not take the mark straight off again
  let stampLanding = false;

  /** back to this step when the toast's Undo takes the mark off, if the player is still on the step it handed to */
  function returnFrom(handedTo: Step) {
    const route = navigator.current;
    if (route.screen === 'step' && route.stepId === handedTo.id) navigator.pop();
  }

  async function onDoneTapped() {
    if (stampLanding) return;
    if (done) return void setStepDone(step, false);
    stampLanding = true;
    const handedTo = handOffStep;
    handingOverTo = handedTo;
    const celebrating = setStepDone(step, true, {onUndo: handedTo ? () => returnFrom(handedTo) : undefined});
    await tick();
    await stampLands(doneButton!.querySelector('.doneLabel')!, doneButton!, -6);
    stampLanding = false;
    if (celebrating || !handedTo) return void (handingOverTo = null);
    openStepFromTitle(doneButton!.querySelector<HTMLElement>('.nextTitle'), handedTo.id);
  }
</script>

<div class="doneBar">
  {#if stillOpenBefore}
    <TearStrip id="markStepDone" openCount={stillOpenBefore} onTorn={onDoneTapped} />
  {:else}
    <button
      class={['button', 'doneButton', done ? 'isDone' : 'primary']}
      id="markStepDone"
      aria-pressed={done}
      aria-label={handOffStep
        ? `Done, then ${serialOf(handOffStep)}: ${maskSpoilers(shortTitle(handOffStep), handOffStep.id)}`
        : done
          ? 'Done: mark not done'
          : 'Mark done'}
      onclick={onDoneTapped}
      bind:this={doneButton}
      in:fade={{duration: 150}}
      out:popOut
    >
      <span class={['doneLabel', done && 'stampInk']} {@attach pulse(handOffStep || done ? 'Done' : 'Mark done')}>
        {#if !done}<Icon name="check" />{/if}{handOffStep || done ? 'Done' : 'Mark done'}
      </span>
      {#if handOffStep}
        <span class="handOff" in:popIn out:popOut>
          <span class="nextTicket">
            <span class="serial">{serialOf(handOffStep)}</span>
            <span class="nextTitle">{maskSpoilers(shortTitle(handOffStep), handOffStep.id)}</span>
          </span>
          <Icon name="chevron" />
        </span>
      {:else if done}
        <span class="undoHint">Mark not done</span>
      {/if}
    </button>
  {/if}
</div>

<style>
  /* pinned above the tab bar while the step scrolls under it; the last thing in the column, so it never covers the foot */
  .doneBar {
    position: sticky;
    /* sticky insets count from inside the scroller's padding (Screen.svelte: --bottom-clear + --space-6): this lands
       the bar's foot on the tab bar */
    bottom: calc(-1 * var(--space-6));
    z-index: 5;
    margin: var(--space-6) calc(-1 * var(--space-2)) 0;
    padding: var(--space-4) var(--space-2) var(--space-2);
    background: linear-gradient(transparent, var(--color-background) var(--space-4));
    /* the tear strip and the Done button trade places in one cell, never stacked */
    display: grid;
  }
  .doneBar > :global(*) {
    grid-area: 1 / 1;
  }
  /* a toast (Story moves on · Undo) rises above the bar instead of covering the stamp; 56px is the button's height */
  :global(html:has(.doneBar) .toast:not(#_)) {
    bottom: calc(var(--bottom-clear) + var(--tab-bar-height) + var(--keyboard-inset, 0px) + 56px + var(--space-4));
  }
  .doneButton {
    position: relative;
    width: 100%;
    min-height: 56px;
    gap: var(--space-3);
    padding: 0 var(--space-4);
    box-shadow: var(--shadow-floating);
    transition:
      transform var(--duration-fast) var(--ease-out),
      background-color var(--duration-base) var(--ease-out),
      color var(--duration-base) var(--ease-out);
  }
  .doneButton.isDone {
    color: var(--color-on-success);
    background: var(--color-success);
  }
  .doneButton.isDone:active {
    background: color-mix(in srgb, var(--color-success) 80%, var(--color-background));
  }
  .doneLabel {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
  }
  /* done: the label is the rubber stamp itself, in dark ink on the lime stub */
  .doneLabel.stampInk {
    padding: 2px 9px 1px;
    font-size: var(--font-size-display-l);
    line-height: 1;
    color: var(--color-on-success);
    border-color: currentColor;
    transform: rotate(-6deg);
  }
  /* the next ticket, across a perforation: its number in serial numerals, its title in display type */
  .handOff {
    display: flex;
    flex: 1;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    padding-left: var(--space-3);
    border-left: 2px dotted color-mix(in srgb, currentColor 35%, transparent);
  }
  .nextTicket {
    display: grid;
    flex: 1;
    min-width: 0;
    gap: 2px;
    text-align: left;
  }
  .handOff .serial {
    font-size: var(--font-size-display-xs);
    opacity: 0.75;
  }
  .nextTitle {
    overflow: hidden;
    text-overflow: ellipsis;
    font: 800 var(--font-size-display-m) / 1 var(--font-family-display);
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
  }
  .undoHint {
    flex: 1;
    font: var(--font-footnote);
    text-align: right;
    opacity: 0.75;
  }
</style>

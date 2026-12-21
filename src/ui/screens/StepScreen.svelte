<!-- One step of the route, opened mid-session to see how to play it: its ticket, what becomes missable, where / bring /
     approach / tips, where it is (street view or region), reward / trophies, sources, the steps either side, and the
     Done bar pinned at the thumb. The list row's title morphs into this screen's title. -->
<script lang="ts">
  import {untrack} from 'svelte';
  import {navigator} from '../../app/navigation.svelte.ts';
  import {progressDocument} from '../../app/progress.svelte.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {stepById, trophiesForStep} from '../../model/guide.ts';
  import {tipBullets} from '../../model/stepText.ts';
  import {maskSpoilers, toBullets} from '../../model/text.ts';
  import Icon from '../parts/Icon.svelte';
  import Rich from '../parts/Rich.svelte';
  import ApproachGrid from '../parts/step/ApproachGrid.svelte';
  import BringList from '../parts/step/BringList.svelte';
  import Bullets from '../parts/step/Bullets.svelte';
  import MissCallout from '../parts/step/MissCallout.svelte';
  import PonrGate from '../parts/step/PonrGate.svelte';
  import StepDoneBar from '../parts/step/StepDoneBar.svelte';
  import StepFooter from '../parts/step/StepFooter.svelte';
  import StepMap from '../parts/step/StepMap.svelte';
  import StepTicket from '../parts/step/StepTicket.svelte';
  import {stepScreenTitleTransitionName} from '../parts/transitionNames.ts';
  import {glideOnReflow} from '../parts/glideOnReflow.ts';

  let {stepId}: {stepId: string} = $props();
  const step = $derived(stepById(stepId));
  const where = $derived(toBullets(step.where, {listSeparator: true}));
  const tips = $derived(tipBullets(step.tips));
  const reward = $derived(toBullets(step.reward));
  const trophies = $derived(trophiesForStep(step.id));
  // the large title carries the morph's name only while the push lands: on the way back (pop) it has no partner, so it
  // must slide away with its page instead of staying pinned in the corner
  // one StepScreen per step (App.svelte keys it), so the step's name at mount is the one to morph
  let titleMorphName = $state(untrack(() => stepScreenTitleTransitionName(stepId)));
  $effect(() => {
    let frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => (titleMorphName = undefined))));
    return () => cancelAnimationFrame(frame);
  });
</script>

<Screen
  id="step"
  title={maskSpoilers(step.t, step.id)}
  largeTitle
  titleTransitionName={titleMorphName}
  onback={() => navigator.pop()}
>
  <div class="column" {@attach glideOnReflow}>
    <StepTicket {step} />
    <PonrGate {step} />
    <MissCallout {step} />

    {#if where.items.length}
      <section>
        <h2 class="sectionLabel">Where</h2>
        <Bullets items={where.items} ordered={where.ordered} ownerId={step.id} />
      </section>
    {/if}

    <BringList {step} />
    <ApproachGrid {step} />

    {#if tips.length}
      <section>
        <h2 class="sectionLabel">Tips</h2>
        <Bullets items={tips} ownerId={step.id} />
      </section>
    {/if}

    <!-- after the reading: a 330px map pushed Where / Bring / Tips below the fold -->
    <StepMap {step} />

    {#if reward.items.length}
      <section>
        <h2 class="sectionLabel">Reward</h2>
        <div class="reward"><Bullets items={reward.items} ownerId={step.id} /></div>
      </section>
    {/if}

    {#if trophies.length}
      <section>
        <h2 class="sectionLabel">Trophies</h2>
        <ul class="trophies">
          {#each trophies as trophy (trophy.id)}
            <li>
              <button class="trophy" onclick={() => navigator.push({screen: 'trophies'})}>
                <span class={['medal', trophy.tier]}><Icon name="trophy" /></span>
                <span class="name"><Rich text={trophy.name} ownerId={trophy.id} emphasis={false} /></span>
                <span class="tier">
                  {trophy.tier}{#if progressDocument.value.trophies[trophy.id]}<Icon name="check" />{/if}
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    <StepFooter {step} />
    <StepDoneBar {step} />
  </div>
</Screen>

<style>
  /* the title in ticket type: condensed, upper case, balanced over its lines */
  :global(#screen-step .largeTitle) {
    font: var(--font-ticket);
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
    text-wrap: balance;
    overflow-wrap: anywhere;
    view-transition-class: step-title;
  }
  /* a tapped title (a row's, a ticket's, the Done bar's) morphs into this one (transitionNames.ts): it flies ahead of the
     page, clipped to its box as it grows from one line to three, and the tapped line swaps for the title in a blink, so
     neither spills over the bars nor leaves a grey ghost of both on the way */
  :global(::view-transition-group(.step-title)) {
    overflow: clip;
    animation-duration: var(--duration-screen);
    /* front-loaded: the title is home before the page under it arrives, instead of printing over its ticket */
    animation-timing-function: var(--ease-out);
  }
  :global(::view-transition-old(.step-title)),
  :global(::view-transition-new(.step-title)) {
    animation-duration: 110ms;
  }
  section {
    min-width: 0;
  }
  .reward {
    padding: var(--space-3) var(--space-4);
    border-radius: var(--radius-large);
    color: var(--color-text);
    background: color-mix(in srgb, var(--color-money) 10%, var(--color-surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-money) 35%, transparent);
  }
  .trophies {
    margin: 0;
    padding: 0;
    list-style: none;
    border-radius: var(--radius-large);
    background: var(--color-surface);
    overflow: hidden;
  }
  .trophies li + li {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .trophy {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 52px;
    padding: var(--space-2) var(--space-4);
    border: 0;
    background: transparent;
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .trophy:active {
    background: var(--color-surface-pressed);
  }
  .medal {
    display: grid;
    place-items: center;
    flex: none;
    width: 30px;
    height: 30px;
    border-radius: 50%;
    color: var(--color-text-muted);
    background: var(--color-surface-raised);
  }
  .medal.Gold,
  .medal.Platinum {
    color: var(--color-accent);
  }
  .medal :global(svg) {
    width: 18px;
    height: 18px;
  }
  .name {
    flex: 1;
    min-width: 0;
    font: var(--font-callout);
    font-weight: 600;
    color: var(--color-text);
  }
  .tier {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .tier :global(svg) {
    width: 16px;
    height: 16px;
    color: var(--color-success);
  }
</style>

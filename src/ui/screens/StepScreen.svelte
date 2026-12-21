<!-- One step of the route, opened mid-session to see how to play it: its ticket and actions, what becomes missable,
     where it is (street view or region), then where / bring / approach / tips / reward / trophies, sources, and the
     steps either side. The list row's title morphs into this screen's title. -->
<script lang="ts">
  import {untrack} from 'svelte';
  import {navigator} from '../../app/navigation.svelte.ts';
  import {isStepDone, progressDocument, toggleStepDone} from '../../app/progress.svelte.ts';
  import {popIn, popOut, pulse} from '../../kit/transitions.ts';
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
  import StepFooter from '../parts/step/StepFooter.svelte';
  import StepMap from '../parts/step/StepMap.svelte';
  import StepTicket from '../parts/step/StepTicket.svelte';
  import {stepScreenTitleTransitionName} from '../parts/transitionNames.ts';
  import {glideOnReflow} from '../parts/glideOnReflow.ts';

  let {stepId}: {stepId: string} = $props();
  const step = $derived(stepById(stepId));
  const done = $derived(isStepDone(step.id));
  const where = $derived(toBullets(step.where, {listSeparator: true}));
  const tips = $derived(tipBullets(step.tips));
  const reward = $derived(toBullets(step.reward));
  const trophies = $derived(trophiesForStep(step.id));
  let ticketActionInView = $state(true);
  /** follows the ticket's own Mark done button: in view (below the top bar) or scrolled away */
  function watchTicketAction(wrapper: HTMLElement) {
    const button = wrapper.querySelector('#markStepDone');
    if (!button) return;
    const TOP_BAR_PX = 100;
    const observer = new IntersectionObserver(([entry]) => (ticketActionInView = entry.isIntersecting), {
      rootMargin: `-${TOP_BAR_PX}px 0px 0px 0px`,
    });
    observer.observe(button);
    return () => observer.disconnect();
  }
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
  {#snippet actions()}
    <!-- the ticket's Mark done, echoed in the bar once it has scrolled away (never two at once) -->
    {#if !ticketActionInView}
      <button
        class={['barButton', 'barDone', done && 'isDone']}
        id="markStepDoneBar"
        aria-label={done ? 'Mark not done' : 'Mark done'}
        aria-pressed={done}
        onclick={() => toggleStepDone(step)}
        {@attach pulse(done)}
        in:popIn
        out:popOut
      >
        <Icon name="check" />
      </button>
    {/if}
  {/snippet}

  <div class="column" {@attach glideOnReflow}>
    <div {@attach watchTicketAction}><StepTicket {step} /></div>
    <MissCallout {step} />
    <StepMap {step} />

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
  </div>
</Screen>

<style>
  /* the title in ticket type: condensed, upper case, balanced over its lines */
  :global(#screen-step .largeTitle) {
    font: var(--font-ticket);
    font-size: 38px;
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
  section {
    min-width: 0;
  }
  .barDone {
    transition:
      color var(--duration-base) var(--ease-out),
      background-color var(--duration-base) var(--ease-out);
  }
  .barDone.isDone {
    color: var(--color-on-success);
    background: var(--color-success);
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

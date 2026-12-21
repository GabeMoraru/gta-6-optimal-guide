<!-- A step's ticket on the map: its chapter band and number, the title, who plays it, where it starts and its state;
     Mark done (in full ink only for the current mission) and Open. -->
<script lang="ts">
  import {openStep} from '../../../app/navigation.svelte.ts';
  import {currentStoryStep, isStepDone, progressDocument, toggleStepDone} from '../../../app/progress.svelte.ts';
  import {pulse} from '../../../kit/transitions.ts';
  import {STEPS, areaNameOf, chapterOfGroup, isTimed, type Step} from '../../../model/guide.ts';
  import {missStateOf} from '../../../model/story.ts';
  import {toBullets} from '../../../model/text.ts';
  import Icon from '../Icon.svelte';
  import Rich from '../Rich.svelte';
  import MapDrawer from './MapDrawer.svelte';

  let {step, ink, onclose}: {step: Step; ink: string; onclose: () => void} = $props();
  const chapter = $derived(chapterOfGroup(step.g));
  const done = $derived(isStepDone(step.id));
  const here = $derived(currentStoryStep().id === step.id);
  const miss = $derived(missStateOf(progressDocument.value, step));
  const firstStop = $derived(toBullets(step.where).items[0] ?? areaNameOf(step) ?? '');
</script>

<MapDrawer
  swapKey={step.id}
  id="mapStepCard"
  {ink}
  heading={chapter.title}
  serial="No. {String(step.index + 1).padStart(3, '0')}/{STEPS.length}"
  {onclose}
>
  <h2 class="title"><Rich text={step.t} ownerId={step.id} emphasis={false} /></h2>
  <p class="facts">
    <span class={['who', step.who]}>{step.who === 'any' ? 'Either' : step.who === 'JL' ? 'J+L' : step.who}</span>
    {#if here}<span class="tag hereTag">Up next</span>{/if}
    {#if done}<span class="tag done"><Icon name="check" />Done</span>
    {:else if miss?.kind === 'missed'}<span class="tag">Missed</span>
    {:else if miss && miss.kind !== 'done'}
      <span class={['tag', 'missable', miss.kind === 'closes' && miss.soon && 'soon']}>
        <Icon name={isTimed(step) ? 'clock' : 'warning'} />{isTimed(step) ? 'Timed' : 'Missable'}
      </span>
    {/if}
    {#if !step.position?.pos}<span class="tag">Approx. area</span>{/if}
  </p>
  {#if firstStop}
    <p class="where"><Icon name="pin" /><span><Rich text={firstStop} ownerId={step.id} /></span></p>
  {/if}
  <div class="actions">
    <button
      class={['button', here && !done && 'primary', done && 'isDone']}
      id="mapMarkDone"
      aria-pressed={done}
      onclick={() => toggleStepDone(step)}
      {@attach pulse(done)}
    >
      <Icon name="check" />{done ? 'Done' : 'Mark done'}
    </button>
    <button class="button" id="mapOpenStep" onclick={() => openStep(step.id)}>Open<Icon name="chevron" /></button>
  </div>
</MapDrawer>

<style>
  .title {
    margin: 0 0 var(--space-2);
    font: var(--font-title);
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
    text-wrap: balance;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
    margin: 0 0 var(--space-2);
  }
  .hereTag {
    color: var(--color-on-accent);
    background: var(--color-accent);
    box-shadow: none;
  }
  .where {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 0 0 var(--space-3);
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .where span {
    display: -webkit-box;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .where :global(svg) {
    width: 16px;
    height: 16px;
    margin-top: 2px;
  }
  .actions {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: var(--space-2);
  }
  .isDone {
    color: var(--color-success);
  }
</style>

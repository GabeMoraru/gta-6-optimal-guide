<!-- The step's ticket under its title: the chapter's ink band (chapter · group, serial number), who plays it, what kind
     of step it is, and the two actions: Mark done (a DONE stamp lands) and, for story missions, I'm here. -->
<script lang="ts">
  import {chapterInk} from '../chapterInk.ts';
  import {currentStoryStep, progressDocument, setStoryStep, toggleStepDone} from '../../../app/progress.svelte.ts';
  import {popIn, popOut, pulse} from '../../../kit/transitions.ts';
  import {reducedMotion} from '../../../kit/motion.ts';
  import {STEP_TYPES, STEPS, WHO_LABEL, chapterOfGroup, type Step} from '../../../model/guide.ts';
  import {isPassed} from '../../../model/story.ts';
  import Icon from '../Icon.svelte';
  import {backOut} from 'svelte/easing';
  import {fade} from 'svelte/transition';

  let {step}: {step: Step} = $props();
  const chapter = $derived(chapterOfGroup(step.g));
  const ink = $derived(chapterInk(chapter.number));
  const doneAt = $derived(progressDocument.value.done[step.id]);
  const done = $derived(doneAt !== undefined);
  const isStory = $derived(step.type === 'story' && step.chapter != null);
  const here = $derived(currentStoryStep().id === step.id);
  const passed = $derived(!done && isPassed(progressDocument.value, step));
  const stampDate = $derived(
    // 0 (or a stray tiny value) = marked before times were kept
    doneAt > 1e12 ? new Date(doneAt).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : '',
  );

  /** the DONE stamp slams down: big and faint to its place, a little squash on landing */
  const stampDown = (node: Element) =>
    reducedMotion.matches
      ? fade(node, {duration: 150})
      : {
          duration: 420,
          easing: backOut,
          css: (t: number) => `opacity:${Math.min(1, t * 2.5)};transform:scale(${2 - t})`,
        };
</script>

<article class="stepTicket ticket" style:--ink={ink}>
  <header class="band guilloche">
    <span class="where">
      <span class="chapter">{chapter.title}</span><span class="groupName">{step.group.name}</span>
    </span>
    <span class="serial number">
      No. {String(step.index + 1).padStart(3, '0')}<span class="of">/{STEPS.length}</span>
    </span>
  </header>

  <div class="facts">
    <span class={['who', step.who]}>{WHO_LABEL[step.who]}</span>
    <span class="tag">{STEP_TYPES[step.type].label}</span>
    {#if passed}<span class="tag">Passed</span>{/if}
    {#if step.unv}<span class="tag">Unverified</span>{/if}
  </div>

  <div class="actions">
    <button
      class={['button', 'markDone', done ? 'isDone' : 'primary']}
      id="markStepDone"
      aria-pressed={done}
      onclick={() => toggleStepDone(step)}
      {@attach pulse(done)}
    >
      <Icon name="check" />{done ? 'Done' : 'Mark done'}
    </button>
    {#if isStory}
      <div class="hereSlot">
        {#if here}
          <span class="hereChip" in:popIn out:popOut><Icon name="pin" />You are here</span>
        {:else}
          <button class="button hereButton" id="setStoryStep" in:popIn out:popOut onclick={() => setStoryStep(step.id)}>
            <Icon name="pin" />I'm here
          </button>
        {/if}
      </div>
    {/if}
  </div>

  {#if done}
    <div class="stamp" in:stampDown out:popOut aria-hidden="true">
      <span class="stampFace">
        Done{#if stampDate}<small>{stampDate}</small>{/if}
      </span>
    </div>
  {/if}
</article>

<style>
  .stepTicket {
    margin-bottom: var(--space-2);
  }
  .band {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: 52px;
    padding: var(--space-2) var(--space-4);
    color: var(--color-text);
  }
  .where {
    display: grid;
    gap: 3px;
    min-width: 0;
  }
  .chapter,
  .groupName {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chapter {
    font: 800 15px/1 var(--font-family-display);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
  }
  .groupName {
    font: var(--font-caption);
    color: color-mix(in srgb, var(--color-text) 80%, var(--ink));
  }
  .number {
    flex: none;
    white-space: nowrap;
  }
  .of {
    color: var(--color-text-muted);
  }
  .facts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px var(--space-2);
    padding: var(--space-3) var(--space-4) 0;
  }
  .actions {
    display: flex;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4) var(--space-4);
  }
  .markDone {
    flex: 1;
    transition:
      transform var(--duration-fast) var(--ease-out),
      background-color var(--duration-base) var(--ease-out),
      color var(--duration-base) var(--ease-out);
  }
  .markDone.isDone {
    background: var(--color-success);
    color: var(--color-on-success);
  }
  .markDone.isDone:active {
    background: color-mix(in srgb, var(--color-success) 80%, var(--color-background));
  }
  /* half the row whatever it holds: "I'm here" swapping for the wider "You are here" never resizes Mark done */
  .hereSlot {
    display: grid;
    flex: 1;
    min-width: 0;
  }
  .hereSlot > :global(*) {
    grid-area: 1 / 1;
  }
  .hereButton {
    padding: 0 var(--space-4);
  }
  .hereChip {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border-radius: var(--radius-medium);
    font: var(--font-headline);
    font-size: 15px;
    color: var(--color-accent);
    box-shadow: inset 0 0 0 2px var(--color-accent);
  }
  .hereChip :global(svg),
  .hereButton :global(svg) {
    width: 18px;
    height: 18px;
  }
  /* the DONE stamp: lime ink, a double rule, set at an angle over the ticket's top right */
  .stamp {
    position: absolute;
    top: 58px;
    right: var(--space-3);
    pointer-events: none;
  }
  .stampFace {
    display: grid;
    justify-items: center;
    padding: 4px 10px 5px;
    border: 3px double var(--color-success);
    border-radius: 8px;
    font: 900 26px/0.9 var(--font-family-display);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-success);
    transform: rotate(-9deg);
    opacity: 0.92;
    mix-blend-mode: screen;
  }
  .stampFace small {
    font: var(--font-serial);
    font-size: 11px;
    letter-spacing: 0.06em;
  }
</style>

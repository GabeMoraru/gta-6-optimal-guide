<!-- The step's ticket under its title: the chapter's ink band (chapter · group, serial number), who plays it, what kind
     of step it is, whether it is where the story stands ("You are here", or I'm here to move it), and a DONE stamp once
     it is marked done (the screen's Done bar at the thumb marks it). -->
<script lang="ts">
  import {chapterInk} from '../chapterInk.ts';
  import {currentStoryStep, progressDocument, setStoryStep} from '../../../app/progress.svelte.ts';
  import {popIn, popOut} from '../../../kit/transitions.ts';
  import {reducedMotion} from '../../../kit/motion.ts';
  import {
    STEP_TYPES,
    STEPS,
    WHO_LABEL,
    chapterOfGroup,
    groupNameBeside,
    shortTitle,
    type Step,
  } from '../../../model/guide.ts';
  import {isPassed} from '../../../model/story.ts';
  import Icon from '../Icon.svelte';
  import {backOut} from 'svelte/easing';
  import {fade} from 'svelte/transition';

  let {step}: {step: Step} = $props();
  const chapter = $derived(chapterOfGroup(step.g));
  const ink = $derived(chapterInk(chapter.number));
  // the group's name only where it adds to the chapter's and the mission's (a group named after either repeats it)
  const groupName = $derived(groupNameBeside(step.group, chapter.title, shortTitle(step)));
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
      <span class="chapter">{chapter.title}</span>{#if groupName}<span class="groupName">{groupName}</span>{/if}
    </span>
    <span class="serial number">
      No. {String(step.index + 1).padStart(3, '0')}<span class="of">/{STEPS.length}</span>
    </span>
  </header>

  <div class="facts">
    <span class={['who', step.who]}>{WHO_LABEL[step.who]}</span>
    <span class="tag">{STEP_TYPES[step.type].label}</span>
    {#if isStory && here}<span class="tag here" in:popIn out:popOut><Icon name="pin" />You are here</span>{/if}
    {#if passed}<span class="tag">Passed</span>{/if}
    {#if step.unv}<span class="tag">Unverified</span>{/if}
  </div>

  <!-- a done mission is no place to move the story back to (Undo is); and Done never reflows the ticket it stamps -->
  {#if isStory && !here && !done}
    <div class="actions" out:popOut>
      <button class="button hereButton" id="setStoryStep" in:popIn onclick={() => setStoryStep(step.id)}>
        <Icon name="pin" />I'm here
      </button>
    </div>
  {:else}
    <div class="actionsGap"></div>
  {/if}

  {#if done}
    <div class="stamp" in:stampDown out:popOut aria-hidden="true">
      <span class="stampFace stampInk">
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
    font: var(--font-serial);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
  }
  .groupName {
    font: var(--font-footnote);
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
    padding: var(--space-3) var(--space-4) var(--space-4);
  }
  .actionsGap {
    height: var(--space-4);
  }
  .hereButton :global(svg) {
    width: 18px;
    height: 18px;
  }
  /* where the story stands: a quiet tag in the facts row, in the current step's ink (never a second yellow action) */
  .here {
    color: var(--color-accent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--color-accent) 55%, transparent);
  }
  .here :global(svg) {
    width: 12px;
    height: 12px;
  }
  /* the DONE stamp: lime ink, a double rule, set at an angle over the ticket's top right */
  .stamp {
    position: absolute;
    top: 42px;
    right: var(--space-3);
    pointer-events: none;
  }
  .stampFace {
    display: grid;
    justify-items: center;
    padding: 4px 10px 5px;
    font-size: var(--font-size-display-xl);
    line-height: 0.9;
    transform: rotate(-9deg);
    opacity: 0.92;
    mix-blend-mode: screen;
  }
  .stampFace small {
    font: var(--font-serial);
    font-size: var(--font-size-display-xs);
    letter-spacing: 0.06em;
  }
</style>

<!-- "Where are you in the story?": every story mission by chapter, the current one in yellow and scrolled into view.
     A tap moves "You are here" there and closes. -->
<script lang="ts">
  import {centerInScroller} from '../parts/centerInScroller.ts';
  import {currentStoryStep, isStepDone, progressDocument, setStoryStep} from '../../app/progress.svelte.ts';
  import type {SheetProps} from '../../kit/sheets.svelte.ts';
  import {CHAPTERS, STORY_STEPS} from '../../model/guide.ts';
  import {countDone} from '../../model/story.ts';
  import Icon from '../parts/Icon.svelte';
  import Rich from '../parts/Rich.svelte';

  let {close}: SheetProps = $props();

  const chapters = CHAPTERS.map((chapter) => ({
    chapter,
    steps: STORY_STEPS.filter((step) => chapter.groups.includes(step.group)),
  })).filter((section) => section.steps.length);
  const current = $derived(currentStoryStep());

  function pick(stepId: string) {
    setStoryStep(stepId);
    close();
  }
  /** the current mission sits in the middle of the sheet on open */
  const scrollToCurrent = (list: HTMLElement) => centerInScroller(list.querySelector('[aria-current="step"]'));
</script>

<p class="note">Pick the mission you’re on. Steps before it count as behind you; tick them done any time.</p>

<div {@attach scrollToCurrent}>
  {#each chapters as { chapter, steps } (chapter.key)}
    <section>
      <h3 class="sectionLabel">
        {chapter.title}<span class="count">{countDone(progressDocument.value, steps).done}/{steps.length}</span>
      </h3>
      <ol class="missions ticket">
        {#each steps as step (step.id)}
          <li>
            <button
              class={['mission', step === current && 'here', isStepDone(step.id) && 'done']}
              id="pickStory-{step.id}"
              aria-current={step === current ? 'step' : undefined}
              onclick={() => pick(step.id)}
            >
              <span class="serial number">{String(STORY_STEPS.indexOf(step) + 1).padStart(2, '0')}</span>
              <span class="title"><Rich text={step.t} ownerId={step.id} emphasis={false} /></span>
              {#if step === current}<span class="tag hereTag">You are here</span>
              {:else if isStepDone(step.id)}<span class="doneMark">
                  <Icon name="check" /><span class="srOnly">Done</span>
                </span>{/if}
            </button>
          </li>
        {/each}
      </ol>
    </section>
  {/each}
</div>

<style>
  .note {
    margin: 0;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .missions {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .missions > li + li {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .mission {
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
  .mission:active {
    background: var(--color-surface-pressed);
  }
  .number {
    flex: none;
    width: 2ch;
    color: var(--color-text-faint);
  }
  .title {
    flex: 1;
    min-width: 0;
    font: var(--font-headline);
    color: var(--color-text-muted);
  }
  .done .title {
    color: var(--color-text-faint);
  }
  .here {
    background: color-mix(in srgb, var(--color-accent) 14%, transparent);
  }
  .here .title,
  .here .number {
    color: var(--color-accent);
  }
  .hereTag {
    color: var(--color-on-accent);
    background: var(--color-accent);
    box-shadow: none;
  }
  .doneMark {
    display: grid;
    color: var(--color-success);
  }
  .doneMark :global(svg) {
    width: 18px;
    height: 18px;
  }
</style>

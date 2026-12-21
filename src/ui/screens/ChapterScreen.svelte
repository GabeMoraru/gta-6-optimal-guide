<!-- One chapter of the route: its ink band, then each group as a section with its steps in play order. Opens scrolled
     to the current mission when the player is in this chapter. -->
<script lang="ts">
  import {centerInScroller} from '../parts/centerInScroller.ts';
  import {chapterInk} from '../parts/chapterInk.ts';
  import {navigator} from '../../app/navigation.svelte.ts';
  import {currentStoryStep, progressDocument} from '../../app/progress.svelte.ts';
  import {pulse, reveal as revealList} from '../../kit/transitions.ts';
  import {untrack} from 'svelte';
  import Screen from '../../kit/ui/Screen.svelte';
  import {CHAPTERS, STEPS, groupNameBeside} from '../../model/guide.ts';
  import {countDone, isPassed} from '../../model/story.ts';
  import {storyChapterByNumber} from '../../model/storyArc.ts';
  import {toBullets} from '../../model/text.ts';
  import Rich from '../parts/Rich.svelte';
  import StepRow from '../parts/StepRow.svelte';

  let {chapterKey}: {chapterKey: string} = $props();
  const chapter = $derived(CHAPTERS.find((each) => each.key === chapterKey) ?? CHAPTERS[0]);
  const ink = $derived(chapterInk(chapter.number));
  const sections = $derived(
    chapter.groups.map((group) => {
      const steps = STEPS.filter((step) => step.g === group.id);
      return {group, steps, ...countDone(progressDocument.value, steps)};
    }),
  );
  const story = $derived(chapter.number == null ? null : storyChapterByNumber(chapter.number));
  const passed = $derived(
    chapter.number != null && chapter.number < (currentStoryStep().chapter ?? 0) && chapter.number !== 99,
  );

  /** brings the current mission's row into view on open (only then: marking it done must not scroll the list) */
  function scrollToCurrent(list: HTMLElement) {
    const currentStepId = untrack(() => currentStoryStep().id);
    centerInScroller(list.querySelector(`[data-step="${CSS.escape(currentStepId)}"]`));
  }
</script>

<Screen id="chapter" title={chapter.title} largeTitle onback={() => navigator.pop()}>
  <div class="band guilloche" style:--ink={ink}>
    {#if story}
      <ul class="bullets recap">
        {#each toBullets(story.recap).items as line (line)}
          <li><Rich text={line} ownerId="chapter-{chapter.key}" emphasis={false} /></li>
        {/each}
      </ul>
    {/if}
    {#if passed}<p class="passed">You're past this chapter. Anything not done here is behind you.</p>{/if}
  </div>

  <div class="sections" {@attach scrollToCurrent}>
    {#each sections as { group, steps, done, total } (group.id)}
      <section class="section">
        {#if groupNameBeside(group, chapter.title)}
          <h2 class="sectionLabel">{group.name}<span class="count" {@attach pulse(done)}>{done}/{total}</span></h2>
        {/if}
        {#if group.note}
          <p class={['note', !groupNameBeside(group, chapter.title) && 'unheaded']}>{group.note}</p>
        {/if}
        <div class="rows ticket" {@attach revealList}>
          {#each steps as step (step.id)}
            <div class={['rowWrap', isPassed(progressDocument.value, step) && 'passedRow']}>
              <StepRow {step} number={step.index + 1} />
            </div>
          {/each}
        </div>
      </section>
    {/each}
  </div>
</Screen>

<style>
  .band {
    margin: 0 calc(var(--page-gutter) * -1) var(--space-2);
    padding: var(--space-4) var(--page-gutter);
  }
  .recap {
    gap: var(--space-1);
  }
  .recap > li {
    color: var(--color-text);
  }
  .passed {
    margin: var(--space-2) 0 0;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .note {
    margin: calc(var(--space-1) * -1) 0 var(--space-2);
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .note.unheaded {
    margin-top: var(--space-4);
  }
  .rows {
    border-radius: var(--radius-large);
  }
  .rowWrap + .rowWrap {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .passedRow {
    opacity: 0.55;
  }
</style>

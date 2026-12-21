<!-- One chapter of the route: its ink band, then each group as a section with its steps in play order. Opens scrolled
     to the current mission when the player is in this chapter. -->
<script lang="ts">
  import {navigator} from '../../app/navigation.svelte.ts';
  import {currentStoryStep, progressDocument} from '../../app/progress.svelte.ts';
  import {reveal as revealList} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {CHAPTERS, STEPS} from '../../model/guide.ts';
  import {countDone, isPassed} from '../../model/story.ts';
  import {storyChapterByNumber} from '../../model/storyArc.ts';
  import Rich from '../parts/Rich.svelte';
  import StepRow from '../parts/StepRow.svelte';

  let {chapterKey}: {chapterKey: string} = $props();
  const chapter = $derived(CHAPTERS.find((each) => each.key === chapterKey) ?? CHAPTERS[0]);
  const ink = $derived(
    chapter.number == null || chapter.number > 5 ? 'var(--ink-chapter-extra)' : `var(--ink-chapter-${chapter.number})`,
  );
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

  /** brings the current mission's row into view on open */
  function scrollToCurrent(list: HTMLElement) {
    const row = list.querySelector<HTMLElement>(`[data-step="${CSS.escape(currentStoryStep().id)}"]`);
    if (row) row.scrollIntoView({block: 'center'});
  }
</script>

<Screen id="chapter" title={chapter.title} largeTitle onback={() => navigator.pop()}>
  <div class="band guilloche" style:--ink={ink}>
    {#if story}<p class="recap"><Rich text={story.recap} ownerId="chapter-{chapter.key}" emphasis={false} /></p>{/if}
    {#if passed}<p class="passed">You're past this chapter. Anything not done here is behind you.</p>{/if}
  </div>

  <div class="sections" {@attach scrollToCurrent}>
    {#each sections as { group, steps, done, total } (group.id)}
      <section class="section">
        <h2 class="sectionLabel">{group.name}<span class="count">{done}/{total}</span></h2>
        {#if group.note}<p class="note">{group.note}</p>{/if}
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
    margin: 0;
    font: var(--font-callout);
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
    color: var(--color-text-faint);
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

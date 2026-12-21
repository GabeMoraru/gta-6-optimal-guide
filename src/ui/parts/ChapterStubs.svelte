<!-- The ticket book's stubs: one per chapter, its ink as a flat field, done/total in serial numerals, and the chapter
     the player is in marked. Torn along perforations. -->
<script lang="ts">
  import {chapterInk} from './chapterInk.ts';
  import {navigator} from '../../app/navigation.svelte.ts';
  import {currentStoryStep, progressDocument} from '../../app/progress.svelte.ts';
  import {CHAPTERS, stepsOfChapter, type Chapter} from '../../model/guide.ts';
  import {countDone} from '../../model/story.ts';
  import Icon from './Icon.svelte';

  const currentChapterKey = $derived(String(currentStoryStep().chapter));
  const currentChapterNumber = $derived(currentStoryStep().chapter ?? 0);
  /** a story chapter the player has moved past (post-game and any-time chapters never are) */
  const isBehind = (chapter: Chapter) =>
    chapter.number != null && chapter.number !== 99 && chapter.number < currentChapterNumber;
  const inkOf = (chapter: Chapter) => chapterInk(chapter.number);
  const numeralOf = (chapter: Chapter) =>
    chapter.number == null ? '∞' : chapter.number === 99 ? '★' : chapter.number === 0 ? 'P' : String(chapter.number);
  const stats = $derived(
    CHAPTERS.map((chapter) => ({chapter, ...countDone(progressDocument.value, stepsOfChapter(chapter))})),
  );
</script>

<div class="stubs">
  {#each stats as { chapter, done, total }, index (chapter.key)}
    {#if index}<div class="perforation" aria-hidden="true"></div>{/if}
    <button
      class={[
        'stub',
        chapter.key === currentChapterKey && 'current',
        done === total && 'complete',
        isBehind(chapter) && 'behind',
      ]}
      style:--ink={inkOf(chapter)}
      style:--fraction={total ? done / total : 0}
      data-chapter={chapter.key}
      onclick={() => navigator.push({screen: 'chapter', chapterKey: chapter.key})}
    >
      <span class="numeral" aria-hidden="true">{numeralOf(chapter)}</span>
      <span class="text">
        <span class="name">{chapter.title}</span>
        <span class="sub">
          {#if chapter.key === currentChapterKey}<span class="here">You are here</span>{/if}
          {#if isBehind(chapter) && done < total}<span class="behindTag">Behind you</span>{/if}
          <span class="serial">{done}/{total}</span>
          {chapter.number == null ? 'any time' : 'steps'}
        </span>
        <span class="meter" style:--meter-ink="var(--ink)"><span></span></span>
      </span>
      <span class="go" aria-hidden="true"><Icon name="chevron" /></span>
    </button>
  {/each}
</div>

<style>
  .stubs {
    border-radius: var(--radius-large);
    background: var(--color-surface);
    box-shadow: var(--shadow-raised);
    overflow: clip;
  }
  .stub {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 76px;
    padding: var(--space-3) var(--space-3) var(--space-3) 0;
    border: 0;
    background: transparent;
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .stub:active {
    background: var(--color-surface-pressed);
  }
  .numeral {
    display: grid;
    place-items: center;
    align-self: stretch;
    width: 58px;
    margin: calc(var(--space-3) * -1) 0;
    font: 900 var(--font-size-display-2xl) / 1 var(--font-family-display);
    /* full ink on its 14% tint: every chapter ink clears 4:1 (large text needs 3:1); current inverts to a solid block */
    color: var(--ink);
    background: color-mix(in srgb, var(--ink) 14%, var(--color-surface));
    transition:
      background-color var(--duration-base) var(--ease-out),
      color var(--duration-base) var(--ease-out);
  }
  .current .numeral {
    color: var(--color-background);
    background: var(--ink);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 5px;
  }
  .name {
    font: var(--font-title);
    font-size: var(--font-size-display-l);
    letter-spacing: var(--tracking-display);
    text-transform: uppercase;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .sub {
    display: flex;
    align-items: center;
    gap: 6px;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .here {
    padding: 2px 6px;
    border-radius: var(--radius-xs);
    font: var(--font-caption);
    color: var(--color-on-accent);
    background: var(--color-accent);
  }
  .behindTag {
    padding: 2px 6px;
    border-radius: var(--radius-xs);
    font: var(--font-caption);
    color: var(--color-text-muted);
    box-shadow: inset 0 0 0 1px var(--color-line-strong);
  }
  .behind .name {
    color: var(--color-text-muted);
  }
  .complete .name::after {
    content: ' ✓';
    color: var(--color-success);
  }
  .go {
    color: var(--color-text-faint);
  }
  .go :global(svg) {
    width: 16px;
    height: 16px;
  }
  .perforation {
    margin: 0;
    background:
      radial-gradient(circle, var(--color-background) 2.4px, transparent 2.8px) 0 50% / 10px 6px repeat-x,
      var(--color-surface);
  }
</style>

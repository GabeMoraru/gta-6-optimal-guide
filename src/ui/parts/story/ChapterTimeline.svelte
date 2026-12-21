<!-- "Previously on…": the story as a stack of ticket stubs, one per chapter in its ink. Chapters behind the player show
     the spoiler-safe recap; the one they're in is open; chapters ahead keep even their recap under foil. What really
     happens always sits under foil. -->
<script lang="ts">
  import {chapterInk} from '../chapterInk.ts';
  import {navigator} from '../../../app/navigation.svelte.ts';
  import {currentStoryStep, progressDocument} from '../../../app/progress.svelte.ts';
  import {STORY_STEPS} from '../../../model/guide.ts';
  import {chapterStateOf} from '../../../model/endings.ts';
  import {countDone} from '../../../model/story.ts';
  import {STORY_CHAPTERS} from '../../../model/storyArc.ts';
  import {toBullets} from '../../../model/text.ts';
  import Foil from '../Foil.svelte';
  import Icon from '../Icon.svelte';
  import {glideOnReflow} from '../glideOnReflow.ts';
  import {unfold} from '../unfold.ts';
  import Rich from '../Rich.svelte';

  const currentChapterNumber = $derived(currentStoryStep().chapter ?? 0);
  const STATE_LABEL = {done: 'Behind you', here: 'You are here', ahead: 'Ahead'} as const;
  const chapters = $derived(
    STORY_CHAPTERS.map((chapter) => {
      const storySteps = STORY_STEPS.filter((step) => step.chapter === chapter.n);
      const {done, total} = countDone(progressDocument.value, storySteps);
      return {
        chapter,
        state: chapterStateOf(chapter.n, currentChapterNumber),
        done,
        total: total || chapter.missionTitles.length,
        ink: chapterInk(chapter.n),
      };
    }),
  );
  // the chapter the player is in starts open, and opens when the story pointer moves into another; the rest fold
  let openChapters: Record<number, boolean> = $state({[currentStoryStep().chapter ?? 0]: true});
  $effect(() => {
    openChapters[currentChapterNumber] = true;
  });
</script>

<div class="stack" {@attach glideOnReflow}>
  {#each chapters as { chapter, state, done, total, ink }, index (chapter.n)}
    {#if index}<div class="perforation" aria-hidden="true"></div>{/if}
    <article class={['stub', state]} style:--ink={ink} data-chapter={chapter.n}>
      <h3 class="heading">
        <button
          class={['header', state === 'here' && 'guilloche']}
          aria-expanded={!!openChapters[chapter.n]}
          aria-controls="chapter-{chapter.n}-body"
          onclick={() => (openChapters[chapter.n] = !openChapters[chapter.n])}
        >
          <span class="numeral" aria-hidden="true">{chapter.n === 0 ? 'P' : chapter.n}</span>
          <span class="text">
            <span class="name">{chapter.title}</span>
            <span class="sub">
              <span class={['state', state]}>{STATE_LABEL[state]}</span>
              <span><span class="serial">{state === 'ahead' ? total : `${done}/${total}`}</span> missions</span>
            </span>
          </span>
          <span class={['chevron', openChapters[chapter.n] && 'open']} aria-hidden="true">
            <Icon name="chevronDown" />
          </span>
        </button>
      </h3>
      {#if openChapters[chapter.n]}
        <div class="body" id="chapter-{chapter.n}-body" in:unfold out:unfold>
          <div class="inner">
            {#if state === 'ahead'}
              <p class="label">Recap</p>
              <p class="recap"><Foil text={chapter.recap} spoilerKey="chapter-recap:{chapter.n}" /></p>
            {:else}
              <ul class="bullets">
                {#each toBullets(chapter.recap).items as line, lineIndex (lineIndex)}
                  <li><Rich text={line} ownerId="chapter-{chapter.n}" emphasis={false} /></li>
                {/each}
              </ul>
            {/if}
            <p class="label">What happens</p>
            <ul class="bullets spoiler">
              {#each toBullets(chapter.spoiler).items as line, lineIndex (lineIndex)}
                <li><Foil text={line} spoilerKey="chapter:{chapter.n}" /></li>
              {/each}
            </ul>
            <button
              class="button missions"
              onclick={() => navigator.push({screen: 'chapter', chapterKey: String(chapter.n)})}
            >
              Missions
              <Icon name="chevron" />
            </button>
          </div>
        </div>
      {/if}
    </article>
  {/each}
</div>

<style>
  .stack {
    border-radius: var(--radius-large);
    background: var(--color-surface);
    box-shadow: var(--shadow-raised);
    overflow: clip;
  }
  /* a closing body leaves the flow but stays drawn in its stub (ui/parts/unfold.ts) */
  .stub {
    position: relative;
  }
  .perforation {
    margin: 0;
    background: var(--perforation), var(--color-surface);
  }
  .heading {
    margin: 0;
  }
  .header {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    width: 100%;
    min-height: 72px;
    padding: 0 var(--space-4) 0 0;
    border: 0;
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .guilloche .sub,
  .guilloche .chevron {
    color: var(--color-text);
  }
  .header:not(.guilloche) {
    background: transparent;
  }
  .header:active {
    background: var(--color-surface-pressed);
  }
  .numeral {
    display: grid;
    place-items: center;
    align-self: stretch;
    width: 54px;
    font: 900 var(--font-size-display-2xl) / 1 var(--font-family-display);
    /* full ink on its 14% tint: every chapter ink clears 4:1 (large text needs 3:1); current inverts to a solid block */
    color: var(--ink);
    background: color-mix(in srgb, var(--ink) 14%, var(--color-surface));
  }
  .here .numeral {
    color: var(--color-background);
    background: var(--ink);
  }
  .text {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 5px;
    padding: var(--space-3) 0;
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
  .ahead .name {
    color: var(--color-text-muted);
  }
  .sub {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  .state {
    padding: 2px 6px;
    border-radius: var(--radius-xs);
    font: var(--font-caption);
    box-shadow: inset 0 0 0 1px var(--color-line-strong);
  }
  /* behind the player, not necessarily done: neutral print (lime means done) */
  .state.done {
    color: var(--color-text-muted);
  }
  .state.here {
    color: var(--color-on-accent);
    background: var(--color-accent);
    box-shadow: none;
  }
  .chevron {
    display: grid;
    color: var(--color-text-faint);
    transition: transform var(--duration-base) var(--ease-out);
  }
  .chevron :global(svg) {
    width: 18px;
    height: 18px;
  }
  .chevron.open {
    transform: rotate(180deg);
  }
  .inner {
    display: grid;
    gap: var(--space-2);
    padding: var(--space-3) var(--space-4) var(--space-4) calc(54px + var(--space-3));
  }
  .label {
    margin: var(--space-2) 0 0;
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-faint);
  }
  .label:first-child {
    margin-top: 0;
  }
  .recap {
    margin: 0;
    font: var(--font-callout);
  }
  .spoiler > li::before {
    background: color-mix(in srgb, var(--ink) 60%, var(--color-text-faint));
  }
  .missions {
    justify-self: start;
    min-height: 44px;
    margin-top: var(--space-2);
    padding: 0 var(--space-4);
    font: var(--font-callout);
    font-weight: 600;
  }
  .missions :global(svg) {
    width: 16px;
    height: 16px;
  }
</style>

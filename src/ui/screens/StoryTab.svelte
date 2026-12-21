<!-- The Story tab: the whole story at a glance in four sections behind one segmented control: the chapters so far
     (and the cast), the best-ending tracker, money, and the cheat sheet. -->
<script module lang="ts">
  type StorySection = 'story' | 'ending' | 'money' | 'tips';
  const SECTIONS: {name: StorySection; label: string}[] = [
    {name: 'story', label: 'Story'},
    {name: 'ending', label: 'Ending'},
    {name: 'money', label: 'Money'},
    {name: 'tips', label: 'Tips'},
  ];
  // the section stays picked while the app is open (switching tabs and back)
  const picked = $state({section: 'story' as StorySection});
</script>

<script lang="ts">
  import {haptic} from '../../kit/haptics.ts';
  import {rise} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {CHARACTERS} from '../../model/storyArc.ts';
  import ChapterTimeline from '../parts/story/ChapterTimeline.svelte';
  import CheatSheet from '../parts/story/CheatSheet.svelte';
  import EndingTracker from '../parts/story/EndingTracker.svelte';
  import FoldCard from '../parts/story/FoldCard.svelte';
  import MoneyPanel from '../parts/story/MoneyPanel.svelte';

  const pickedIndex = $derived(SECTIONS.findIndex((section) => section.name === picked.section));
  function pick(section: StorySection) {
    if (section === picked.section) return;
    picked.section = section;
    haptic();
  }
</script>

<Screen id="story" title="Story" largeTitle>
  <div class="segmented picker" role="radiogroup" aria-label="Section" style:--picked={pickedIndex}>
    <span class="thumb" aria-hidden="true"></span>
    {#each SECTIONS as section (section.name)}
      <button
        role="radio"
        id="storySection-{section.name}"
        aria-checked={picked.section === section.name}
        onclick={() => pick(section.name)}
      >
        {section.label}
      </button>
    {/each}
  </div>

  <div class="stage">
    {#key picked.section}
      <div class="section" in:rise={{y: 14}} out:rise={{y: -8, duration: 160}}>
        {#if picked.section === 'story'}
          <h2 class="sectionLabel">Previously on…</h2>
          <ChapterTimeline />
          <h2 class="sectionLabel">Cast</h2>
          <FoldCard title="Who's who" count={CHARACTERS.length} id="cast">
            <dl class="cast">
              {#each CHARACTERS as character (character.name)}
                <div class="person">
                  <dt>{character.name}</dt>
                  <dd>{character.role}</dd>
                </div>
              {/each}
            </dl>
          </FoldCard>
        {:else if picked.section === 'ending'}
          <EndingTracker onEditMoney={() => pick('money')} />
        {:else if picked.section === 'money'}
          <MoneyPanel />
        {:else}
          <CheatSheet />
        {/if}
      </div>
    {/key}
  </div>
</Screen>

<style>
  .picker {
    position: relative;
    margin-bottom: var(--space-2);
  }
  .picker button {
    position: relative;
    z-index: 1;
    min-height: 44px;
  }
  /* the thumb glides under the picked segment instead of each button lighting up */
  .picker button[aria-checked='true'] {
    background: transparent;
    box-shadow: none;
  }
  .thumb {
    position: absolute;
    top: 2px;
    bottom: 2px;
    left: 2px;
    width: calc((100% - 4px - 3 * 2px) / 4);
    border-radius: 8px;
    background: var(--color-surface-pressed);
    box-shadow: var(--shadow-raised);
    transform: translateX(calc(var(--picked) * (100% + 2px)));
    transition: transform var(--duration-base) var(--ease-out);
  }
  .stage {
    display: grid;
    margin-top: var(--space-4);
  }
  .section > :global(.sectionLabel:first-child) {
    margin-top: 0;
  }
  .section {
    grid-area: 1 / 1;
    min-width: 0;
  }
  .cast {
    margin: 0;
    display: grid;
  }
  .person {
    padding: var(--space-2) 0;
  }
  .person + .person {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  dt {
    font: var(--font-headline);
  }
  dd {
    margin: 0;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
  @media (prefers-reduced-motion: reduce) {
    .thumb {
      transition: none;
    }
  }
</style>

<!-- A chapter is finished: ticket stubs in its ink rain down (a 3D scene), the chapter title is stamped COMPLETE, and
     the next chapter is announced by name only (no spoilers). One button carries on. -->
<script lang="ts">
  import {navigator} from '../../app/navigation.svelte.ts';
  import {progressDocument} from '../../app/progress.svelte.ts';
  import Stage from '../../kit/stage/Stage.svelte';
  import {rise} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {STEPS, stepsOfChapter, CHAPTERS} from '../../model/guide.ts';
  import {countDone} from '../../model/story.ts';
  import {chapterTitle} from '../../model/storyArc.ts';

  let {chapter}: {chapter: number} = $props();
  const title = $derived(chapterTitle(chapter) ?? 'Chapter ' + chapter);
  const nextTitle = $derived(chapterTitle(chapter + 1));
  const ink = $derived(chapter > 5 ? 'var(--ink-chapter-extra)' : `var(--ink-chapter-${chapter})`);
  const tally = $derived.by(() => {
    const chapterEntry = CHAPTERS.find((each) => each.number === chapter);
    return countDone(progressDocument.value, chapterEntry ? stepsOfChapter(chapterEntry) : []);
  });
  const doneOverall = $derived(Object.keys(progressDocument.value.done).length);
</script>

<Screen id="chapterDone" title="{title} complete" immersive>
  <div class="celebration" style:--ink={ink}>
    <div class="rain">
      <Stage scene={() => import('../scenes/ticketRain.ts')} label="Ticket stubs falling in celebration">
        {#snippet fallback()}<div class="stageFallback guilloche" aria-hidden="true"></div>{/snippet}
      </Stage>
    </div>
    <div class="card">
      <p class="kicker" in:rise={{delay: 150}}>{chapter === 0 ? 'Prologue' : 'Chapter ' + chapter}</p>
      <h1 class="title" in:rise={{delay: 250}}>{title}</h1>
      <p class="stamp" in:rise={{delay: 450, y: -24}}>Complete</p>
      <p class="tally" in:rise={{delay: 600}}>
        <span class="serial">{tally.done}/{tally.total}</span> steps in this chapter ·
        <span class="serial">{doneOverall}/{STEPS.length}</span> overall
      </p>
      {#if nextTitle}<p class="next" in:rise={{delay: 700}}>Up next: Chapter {chapter + 1} · {nextTitle}</p>{/if}
      <button class="button primary" id="continueRoute" in:rise={{delay: 800}} onclick={() => navigator.pop()}>
        Keep going
      </button>
    </div>
  </div>
</Screen>

<style>
  .celebration {
    position: absolute;
    inset: 0;
    display: grid;
    align-items: end;
    background: radial-gradient(120% 80% at 50% 0%, color-mix(in srgb, var(--ink) 30%, transparent), transparent 70%),
      var(--color-background);
  }
  .rain,
  .stageFallback {
    position: absolute;
    inset: 0;
  }
  .stageFallback {
    opacity: 0.35;
  }
  .card {
    position: relative;
    display: grid;
    gap: var(--space-2);
    padding: var(--space-6) calc(var(--page-gutter) + var(--safe-right)) calc(var(--bottom-clear) + var(--space-6))
      calc(var(--page-gutter) + var(--safe-left));
    background: linear-gradient(transparent, var(--color-background) 30%);
    pointer-events: none;
  }
  .card > * {
    margin: 0;
    pointer-events: auto;
  }
  .kicker {
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--ink);
  }
  .title {
    font: 900 52px/0.92 var(--font-family-display);
    text-transform: uppercase;
    text-wrap: balance;
  }
  .stamp {
    justify-self: start;
    padding: 2px 12px;
    border: 3px double var(--color-success);
    border-radius: 8px;
    font: 900 30px/1.1 var(--font-family-display);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--color-success);
    transform: rotate(-6deg);
  }
  .tally,
  .next {
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .next {
    color: var(--color-text);
    margin-bottom: var(--space-3);
  }
</style>

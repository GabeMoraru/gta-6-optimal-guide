<!-- A chapter is finished: ticket stubs in its ink rain down (a 3D scene), the chapter title is stamped COMPLETE, and
     the hand-off names the next mission and the missables before the next point of no return (no outcomes). Keep
     going grows into that mission's Up next ticket on the Route tab (a shared-element View Transition). -->
<script lang="ts">
  import {chapterInk} from '../parts/chapterInk.ts';
  import {progressDocument} from '../../app/progress.svelte.ts';
  import Stage from '../../kit/stage/Stage.svelte';
  import {rise} from '../../kit/transitions.ts';
  import Screen from '../../kit/ui/Screen.svelte';
  import {STEPS, stepsOfChapter, CHAPTERS, shortTitle} from '../../model/guide.ts';
  import {countDone, missablesBeforeNextPointOfNoReturn, nextUp} from '../../model/story.ts';
  import {chapterTitle} from '../../model/storyArc.ts';
  import {keepGoingIntoUpNextTicket} from '../parts/transitionNames.ts';

  let {chapter}: {chapter: number} = $props();
  const title = $derived(chapterTitle(chapter) ?? 'Chapter ' + chapter);
  const upNext = $derived(nextUp(progressDocument.value));
  const missablesAhead = $derived(missablesBeforeNextPointOfNoReturn(progressDocument.value));
  const ink = $derived(chapterInk(chapter));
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
      <h1 class="title" in:rise={{delay: 250}}>{title}</h1>
      <p class="stamp stampInk" in:rise={{delay: 450, y: -24}}>Complete</p>
      <p class="tally" in:rise={{delay: 600}}>
        <span class="serial">{tally.done}/{tally.total}</span> steps this chapter ·
        <span class="serial">{doneOverall}/{STEPS.length}</span> overall
      </p>
      {#if upNext}<p class="next" in:rise={{delay: 700}}>
          Next: <strong>{shortTitle(upNext)}</strong>{#if missablesAhead}<span class="missablesAhead">
              {missablesAhead}
            </span>{/if}
        </p>{/if}
      <button
        class="button primary"
        id="continueRoute"
        in:rise={{delay: 800}}
        onclick={(event) => keepGoingIntoUpNextTicket(event.currentTarget)}
      >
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
    background:
      radial-gradient(120% 80% at 50% 0%, color-mix(in srgb, var(--ink) 30%, transparent), transparent 70%),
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
  /* no tab bar on this screen (App.svelte hides it): the foot clears the home indicator only */
  .card {
    position: relative;
    display: grid;
    gap: var(--space-2);
    padding: var(--space-6) calc(var(--page-gutter) + var(--safe-right))
      calc(var(--bottom-clear) - var(--tab-bar-height) + var(--space-6)) calc(var(--page-gutter) + var(--safe-left));
    background: linear-gradient(transparent, var(--color-background) 30%);
    pointer-events: none;
  }
  .card > * {
    margin: 0;
    pointer-events: auto;
  }
  .title {
    font: 900 var(--font-size-display-4xl) / 0.92 var(--font-family-display);
    text-transform: uppercase;
    text-wrap: balance;
  }
  .stamp {
    justify-self: start;
    padding: 2px 12px;
    font-size: var(--font-size-display-2xl);
    line-height: 1.1;
    transform: rotate(-4deg);
    /* the tilt reaches past its box: room above and below so it never sits on the lines around it */
    margin: var(--space-2) 0 var(--space-3);
  }
  .tally,
  .next {
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  /* the counts print in full ink, their labels in muted print */
  .tally .serial {
    color: var(--color-text);
  }
  .next {
    margin-bottom: var(--space-3);
    text-wrap: balance;
  }
  .next strong {
    color: var(--color-text);
  }
  /* its own line: run on after the mission's name, it broke that name across lines on an SE */
  .missablesAhead {
    display: block;
    color: var(--color-missable);
  }
  /* Keep going grows into the Up next ticket (transitionNames.ts): the ticket's band fades in over the button, then the
     ticket is drawn out to full height (clipped to the growing box) as it rises into place */
  ::view-transition-group(up-next-ticket) {
    animation-duration: var(--duration-slow);
    animation-timing-function: var(--ease-out);
  }
  ::view-transition-image-pair(up-next-ticket) {
    overflow: clip;
    border-radius: var(--radius-large);
  }
  ::view-transition-old(up-next-ticket) {
    height: 100%;
    object-fit: none;
    object-position: top;
    /* the button stays opaque under the ticket fading in: fading both at once blended yellow and night stock into a
       muddy half-and-half over the screen behind */
    animation: none;
  }
  ::view-transition-new(up-next-ticket) {
    height: 100%;
    object-fit: cover;
    object-position: top;
    animation: var(--duration-fast) var(--ease-out) both kitFadeIn;
  }
</style>

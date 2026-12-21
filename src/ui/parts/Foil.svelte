<!-- A spoiler under scratch-off foil. The text is laid out in place (so wrapping never shifts when it's revealed) and
     covered by silver foil painted on a canvas, line fragment by line fragment, so the words around it stay readable.
     Rub it with a thumb to scratch it off (a vertical drag still scrolls the page); past about half scratched the rest
     flakes away. A tap sweeps it off for you. Enter/Space reveal from the keyboard; screen readers hear "Spoiler".
     Revealed foil stays revealed (progress.revealed), or none shows with the "Show story outcomes" setting. -->
<script lang="ts">
  import {isRevealed, reveal} from '../../app/progress.svelte.ts';
  import {haptic} from '../../kit/haptics.ts';
  import {reducedMotion} from '../../kit/motion.ts';
  import {createFoilScratch} from './foilScratch.ts';

  let {text, spoilerKey}: {text: string; spoilerKey: string} = $props();
  const revealed = $derived(isRevealed(spoilerKey));
  /** this instance was just scratched: the text develops in instead of appearing */
  let justRevealed = $state(false);
  let scratch: ReturnType<typeof createFoilScratch> | null = null;

  function finish() {
    justRevealed = true;
    reveal(spoilerKey);
  }

  /** paints the foil over the text's line boxes and wires the rubbing */
  function foil(wrap: HTMLElement) {
    if (revealed) return;
    scratch = createFoilScratch(wrap, {
      onProgressTick: () => haptic(),
      onCleared: finish,
      reduced: reducedMotion.matches,
    });
    return () => {
      scratch?.dispose();
      scratch = null;
    };
  }

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    scratch?.sweep();
  }
</script>

{#if revealed}
  <span class={['revealed', justRevealed && 'developing']}>{text}</span>
{:else}
  <span
    class="foilWrap"
    role="button"
    tabindex="0"
    aria-label="Spoiler, hidden. Scratch or press to reveal"
    onkeydown={onKeydown}
    {@attach foil}
    ><span class="hiddenText" aria-hidden="true">{text}</span></span
  >
{/if}

<style>
  .foilWrap {
    position: relative;
    border-radius: 4px;
    /* the canvas paints the foil; until it does (or with no canvas) a flat silver stands in */
    background: var(--foil-mid);
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
    outline-offset: 3px;
  }
  .foilWrap:global(.painted) {
    background: transparent;
  }
  .hiddenText {
    /* invisible but laid out: the foil covers exactly the words it hides */
    color: transparent;
  }
  .foilWrap :global(canvas) {
    position: absolute;
    z-index: 1;
    /* horizontal rubs scratch; a vertical drag still scrolls the page */
    touch-action: pan-y;
  }
  .revealed {
    border-radius: 4px;
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
    background: color-mix(in srgb, var(--color-accent) 12%, transparent);
  }
  .developing {
    animation: develop var(--duration-slow) var(--ease-out);
  }
  @keyframes develop {
    from {
      filter: blur(5px);
      opacity: 0.25;
      background: color-mix(in srgb, var(--foil-mid) 60%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .developing {
      animation-duration: 150ms;
    }
  }
</style>

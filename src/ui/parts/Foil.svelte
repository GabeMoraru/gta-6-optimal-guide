<!-- A spoiler under scratch-off foil. The text is laid out in place (so wrapping never shifts when it's revealed) and
     covered by silver foil painted on a canvas, line fragment by line fragment, so the words around it stay readable.
     Rub it with a thumb to scratch it off (a vertical drag still scrolls the page); past about half scratched the rest
     flakes away. A tap sweeps it off for you. The words show through blurred where the foil is gone and sharpen as it
     clears; other foil with the same spoiler develops in at the same moment. Enter/Space reveal from the keyboard; screen readers hear "Spoiler".
     Revealed foil stays revealed (progress.revealed), or none shows with the "Show story outcomes" setting. -->
<script lang="ts">
  import {isRevealed, reveal} from '../../app/progress.svelte.ts';
  import {haptic} from '../../kit/haptics.ts';
  import {DURATION, REDUCED_FADE_MS, reducedMotion} from '../../kit/motion.ts';
  import {cubicOut} from 'svelte/easing';
  import type {TransitionConfig} from 'svelte/transition';
  import {createFoilScratch} from './foilScratch.ts';

  let {text, spoilerKey}: {text: string; spoilerKey: string} = $props();
  const revealed = $derived(isRevealed(spoilerKey));
  /** this instance was just scratched: its words already showed through, only the ink settles */
  let justRevealed = false;
  /** revealed with Enter/Space: focus stays on the words (the foil that had it is gone) */
  let revealedByKeyboard = false;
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
      // a sweep sharpens the words as it goes; never start over once it has
      onUncover: (phase) => {
        if (wrap.dataset.uncover !== 'sweep') wrap.dataset.uncover = phase;
      },
      onCleared: finish,
      reduced: reducedMotion.matches,
    });
    return () => {
      scratch?.dispose();
      scratch = null;
    };
  }

  // the revealed words' tint (.revealed): the settling ink ends on it
  const REVEALED_TINT = 'color-mix(in srgb, var(--color-accent) 12%, transparent)';
  /** in: foil revealed elsewhere develops in (blurred to sharp); scratched here, the shown words' ink settles */
  const develop = (_node: Element): TransitionConfig => {
    if (reducedMotion.matches)
      return {duration: REDUCED_FADE_MS, css: (t) => `opacity:${justRevealed ? 1 : 0.3 + 0.7 * t}`};
    if (justRevealed)
      return {
        duration: DURATION.base,
        easing: cubicOut,
        css: (t) =>
          `background-color:color-mix(in srgb, var(--foil-mid) ${Math.round((1 - t) * 60)}%, ${REVEALED_TINT})`,
      };
    return {
      duration: DURATION.slow,
      easing: cubicOut,
      css: (t) => `filter:blur(${(1 - t) * 5}px);opacity:${0.25 + 0.75 * t}`,
    };
  };

  function onKeydown(event: KeyboardEvent) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    revealedByKeyboard = true;
    scratch?.sweep();
  }
  function keepKeyboardFocus(revealedText: HTMLElement) {
    if (!revealedByKeyboard) return;
    revealedText.tabIndex = -1;
    revealedText.focus({preventScroll: true});
  }
</script>

{#if revealed}
  <span class="revealed" in:develop {@attach keepKeyboardFocus}>{text}</span>
{:else}
  <span
    class="foilWrap"
    role="button"
    tabindex="0"
    aria-label="Spoiler, hidden. Scratch or press to reveal"
    onkeydown={onKeydown}
    {@attach foil}
  >
    <span class="hiddenText" aria-hidden="true">{text}</span>
  </span>
{/if}

<style>
  .foilWrap {
    position: relative;
    /* a 44 px tall rub/tap box around the line (inline padding moves no text); the foil paints the text box only */
    padding: 13px 3px;
    margin: 0 -3px;
    background-clip: content-box;
    border-radius: var(--radius-xs);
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
    border-radius: var(--radius-xs);
    box-decoration-break: clone;
    -webkit-box-decoration-break: clone;
    background: color-mix(in srgb, var(--color-accent) 12%, transparent);
    outline-offset: 3px;
  }
  /* under the foil being scratched the words show through, blurred; a sweep or the last flakes sharpen them */
  .foilWrap:global([data-uncover]) .hiddenText {
    color: inherit;
    filter: blur(4px);
  }
  .foilWrap:global([data-uncover='sweep']) .hiddenText {
    animation: sharpen var(--duration-slow) var(--ease-out) forwards;
  }
  .foilWrap:global([data-uncover='clear']) .hiddenText {
    animation: sharpen var(--duration-base) var(--ease-out) forwards;
  }
  @keyframes sharpen {
    from {
      filter: blur(4px);
    }
    to {
      filter: none;
    }
  }
</style>

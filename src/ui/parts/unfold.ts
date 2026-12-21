/* Transition for a card's body opening under its header, paired with glideOnReflow on the column it sits in. In: the
   body takes its full height at once (what follows glides down by it) and unrolls downward. Out: it leaves the flow at
   once (what follows glides back up over it) and rolls back up. Transforms and clips only: no layout per frame, unlike
   a height fold. Reduced motion: a short fade. */
import {expoOut} from 'svelte/easing';
import {fade, type TransitionConfig} from 'svelte/transition';
import {DURATION, REDUCED_FADE_MS, reducedMotion} from '../../kit/motion.ts';

export function unfold(node: Element, _parameters: unknown, {direction}: {direction: 'in' | 'out' | 'both'}) {
  if (reducedMotion.matches) return fade(node, {duration: REDUCED_FADE_MS});
  const body = node as HTMLElement;
  if (direction === 'out')
    Object.assign(body.style, {
      position: 'absolute',
      top: body.offsetTop + 'px',
      left: body.offsetLeft + 'px',
      width: body.offsetWidth + 'px',
    });
  return {
    duration: DURATION.base,
    // close to the glide's --ease-out, so the clip's edge and what follows move together
    easing: expoOut,
    css: (t) => `clip-path:inset(0 0 ${(1 - t) * 100}% 0);opacity:${Math.min(1, t * 1.6)}`,
  } satisfies TransitionConfig;
}

/* The rubber stamp landing (the Up next ticket's Mark done, the step screen's Done bar): it slams down from big and
   faint to its resting tilt, then what it hit takes the blow with a small squash. Reduced motion: the stamp only fades
   in and nothing moves. Resolves when both have played (about 0.3 s). */
import {animate, DURATION, EASE, reducedMotion} from '../../kit/motion.ts';

export async function stampLands(stamp: Element, struck: Element, restingTurnDegrees: number) {
  const slam = reducedMotion.matches
    ? stamp.animate([{opacity: 0}, {opacity: 1}], {duration: DURATION.fast, fill: 'forwards'})
    : stamp.animate(
        [
          {opacity: 0, transform: `rotate(${restingTurnDegrees - 2}deg) scale(2.4)`},
          // inked early: the ease-in transform leaves it faint too long, and the face it replaces is already gone
          {opacity: 1, offset: 0.25},
          {transform: `rotate(${restingTurnDegrees + 1}deg) scale(0.94)`, offset: 0.7},
          {opacity: 1, transform: `rotate(${restingTurnDegrees}deg) scale(1)`},
        ],
        {duration: DURATION.fast, easing: EASE.in, fill: 'forwards'},
      );
  await slam.finished;
  await animate(
    struck,
    [{transform: 'none'}, {transform: 'translateY(3px) scale(0.985)', offset: 0.35}, {transform: 'none'}],
    {duration: DURATION.fast, easing: EASE.out},
  )?.finished;
}

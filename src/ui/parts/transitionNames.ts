/* view-transition-names shared between screens: the same name on both ends of a push morphs one into the other. One
   function per pairing, so both ends always agree. Only one element per name may be on screen at once. */
import {openStep} from '../../app/navigation.svelte.ts';
import {reducedMotion} from '../../kit/motion.ts';

export const stepTitleTransitionName = (stepId: string) => 'step-title-' + stepId.replace(/[^\w-]/g, '');

/** the step screen's title morphs from the title tapped to open it; under reduced motion screens only cross fade */
export const stepScreenTitleTransitionName = (stepId: string) =>
  reducedMotion.matches ? undefined : stepTitleTransitionName(stepId);

/**
 * Opens a step from a tapped title (a list row's, the next ticket's, a pager's), which takes the step title's name just
 * now so it morphs into the step screen's title. Named only on tap: a name kept at rest would pull every title out of
 * other cross fades (a tab switch), and every row would need one.
 */
export function openStepFromTitle(title: HTMLElement | null | undefined, stepId: string) {
  if (title && !reducedMotion.matches) title.style.viewTransitionName = stepTitleTransitionName(stepId);
  openStep(stepId);
}

/* view-transition-names shared between screens: the same name on both ends of a push morphs one into the other. One
   function per pairing, so both ends always agree. Only one element per name may be on screen at once. */
import {openStep, resetToTab} from '../../app/navigation.svelte.ts';
import {DURATION, EASE, reducedMotion} from '../../kit/motion.ts';

export const stepTitleTransitionName = (stepId: string) => 'step-title-' + stepId.replace(/[^\w-]/g, '');

/**
 * Whether a title may morph into the step screen's: the morph grows a one-line title into three lines, so it needs its
 * clip (`view-transition-class: step-title`, StepScreen.svelte; Safari 18.2+). Without it, or under reduced motion, the
 * title simply moves with its screen.
 */
const titleMorphs = () => !reducedMotion.matches && CSS.supports('view-transition-class', 'step-title');

/** the step screen's title morphs from the title tapped to open it */
export const stepScreenTitleTransitionName = (stepId: string) =>
  titleMorphs() ? stepTitleTransitionName(stepId) : undefined;

/**
 * Opens a step from a tapped title (a list row's, the next ticket's, a pager's), which takes the step title's name just
 * now so it morphs into the step screen's title. Named only on tap: a name kept at rest would pull every title out of
 * other cross fades (a tab switch), and every row would need one.
 */
export function openStepFromTitle(title: HTMLElement | null | undefined, stepId: string) {
  const titleTransitionName = title && titleMorphs() ? stepTitleTransitionName(stepId) : undefined;
  if (titleTransitionName) title!.style.viewTransitionName = titleTransitionName;
  const transition = openStep(stepId);
  if (titleTransitionName && transition)
    transition.ready.then(
      () => landTitleBeforeItsPage(titleTransitionName),
      () => {},
    );
}

/** the share of the page's slide by which the title has risen (or dropped) into place and grown to its lines */
const TITLE_LANDS_AT_SHARE_OF_SLIDE = 0.5;

/**
 * The browser flies a morphing title on one curve, so it is still crossing the screen when the new page's ticket slides
 * in under it and prints over it. Split the flight: up or down (and its growth to three lines) lands by half-way, while
 * sideways it keeps pace with the page. Where the browser's flight isn't found, the CSS one (StepScreen.svelte) stays.
 */
function landTitleBeforeItsPage(titleTransitionName: string) {
  const pseudoElement = `::view-transition-group(${titleTransitionName})`;
  const root = document.documentElement;
  const browserFlight = root
    .getAnimations({subtree: true})
    .find((animation) => (animation.effect as KeyframeEffect | null)?.pseudoElement === pseudoElement);
  const takeOff = (browserFlight?.effect as KeyframeEffect | undefined)?.getKeyframes()[0];
  if (!browserFlight || !takeOff?.transform) return;
  browserFlight.cancel();
  const landing = getComputedStyle(root, pseudoElement);
  const from = new DOMMatrix(String(takeOff.transform));
  const to = new DOMMatrix(landing.transform);
  const duration = DURATION.screen;
  root.animate(
    {transform: [`translate(${from.e}px, ${to.f}px)`, `translate(${to.e}px, ${to.f}px)`]},
    {duration, easing: EASE.screen, pseudoElement},
  );
  root.animate(
    {
      translate: [`0 ${from.f - to.f}px`, '0 0'],
      width: [String(takeOff.width), landing.width],
      height: [String(takeOff.height), landing.height],
    },
    {duration: duration * TITLE_LANDS_AT_SHARE_OF_SLIDE, easing: EASE.out, pseudoElement},
  );
}

const UP_NEXT_TICKET_TRANSITION_NAME = 'up-next-ticket';
/** the Keep going transition under way, until the Route tab's Up next ticket takes its name */
let keepGoingTransition: ViewTransition | undefined;

/**
 * The celebration's Keep going: the button grows into the new Up next ticket on the Route tab's root while the rest
 * cross-fades. Named only for this move (the ticket takes the name as it mounts, `takeKeepGoingName`, and drops it once
 * the move lands); under reduced motion only the cross fade.
 */
export function keepGoingIntoUpNextTicket(button: HTMLElement) {
  if (!reducedMotion.matches) button.style.viewTransitionName = UP_NEXT_TICKET_TRANSITION_NAME;
  const transition = resetToTab('route');
  if (!transition || reducedMotion.matches) return;
  keepGoingTransition = transition;
  void transition.finished.finally(() => {
    if (keepGoingTransition === transition) keepGoingTransition = undefined;
  });
}

/** attach on the Up next ticket: the other end of Keep going's morph, named only while that move runs */
export function takeKeepGoingName(ticket: HTMLElement) {
  const transition = keepGoingTransition;
  if (!transition) return;
  keepGoingTransition = undefined;
  ticket.style.viewTransitionName = UP_NEXT_TICKET_TRANSITION_NAME;
  void transition.finished.finally(() => ticket.style.removeProperty('view-transition-name'));
}

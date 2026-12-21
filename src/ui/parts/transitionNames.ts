/* view-transition-names shared between screens: the same name on both ends of a push morphs one into the other. One
   function per pairing, so both ends always agree. Only one element per name may be on screen at once. */
export const stepTitleTransitionName = (stepId: string) => 'step-title-' + stepId.replace(/[^\w-]/g, '');

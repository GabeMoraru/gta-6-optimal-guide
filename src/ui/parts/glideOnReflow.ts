/* Attachment for a column of blocks: when one grows, shrinks, comes or goes (a ticket swapped for a taller one, a
   strip that appears), the blocks it pushes slide from where they were to their new place instead of jumping. Works
   whatever caused the change: a tap here, or one in a sheet over this screen. */
import {animate, DURATION, EASE} from '../../kit/motion.ts';

export function glideOnReflow(column: HTMLElement) {
  const lastTop = new WeakMap<Element, number>();
  function slideMovedBlocks() {
    for (const block of column.children) {
      const top = (block as HTMLElement).offsetTop,
        was = lastTop.get(block);
      lastTop.set(block, top);
      if (was !== undefined && Math.abs(top - was) >= 1)
        animate(block, [{transform: `translateY(${was - top}px)`}, {transform: 'none'}], {
          duration: DURATION.base,
          easing: EASE.out,
        });
    }
  }
  const resizes = new ResizeObserver(slideMovedBlocks);
  const watchBlocks = () => {
    for (const block of column.children) resizes.observe(block);
  };
  const arrivals = new MutationObserver(() => {
    watchBlocks();
    slideMovedBlocks();
  });
  watchBlocks();
  slideMovedBlocks();
  arrivals.observe(column, {childList: true});
  return () => {
    resizes.disconnect();
    arrivals.disconnect();
  };
}

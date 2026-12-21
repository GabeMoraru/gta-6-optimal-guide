<!-- The Map tab's bottom ticket (a pin's card, a cluster's list, the layers): a guilloche band in its ink with a
     heading, a serial and a close button, then its content. It rises above the tab bar and sinks away; when it shows
     another pin (`swapKey` changes) the new content rises into the same ticket. -->
<script lang="ts">
  import type {Snippet} from 'svelte';
  import {arrive} from '../../../kit/motion.ts';
  import {rise} from '../../../kit/transitions.ts';
  import Icon from '../Icon.svelte';

  let {
    ink = 'var(--color-text-muted)',
    heading,
    serial,
    id,
    swapKey,
    onclose,
    children,
  }: {
    ink?: string;
    heading: string;
    serial?: string;
    id: string;
    swapKey?: string;
    onclose: () => void;
    children: Snippet;
  } = $props();

  let shownKey: string | undefined;
  const swapIn = (key: string | undefined) => (element: HTMLElement) => {
    if (shownKey !== undefined && key !== shownKey)
      arrive(element, [
        {opacity: 0.3, transform: 'translateY(14px)'},
        {opacity: 1, transform: 'none'},
      ]);
    shownKey = key;
  };
</script>

<section
  class="drawer ticket"
  {id}
  style:--ink={ink}
  aria-label={heading}
  in:rise={{y: 48}}
  out:rise={{y: 40, duration: 220}}
  {@attach swapIn(swapKey)}
>
  <header class="band guilloche">
    <span class="heading">{heading}</span>
    {#if serial}<span class="serial">{serial}</span>{/if}
    <button class="close" aria-label="Close" onclick={onclose}><Icon name="close" /></button>
  </header>
  <div class="body">{@render children()}</div>
</section>

<style>
  .drawer {
    display: flex;
    flex-direction: column;
    max-height: calc(var(--screen) - var(--top-clear) - var(--bottom-clear) - 150px);
    box-shadow: var(--shadow-floating);
    pointer-events: auto;
  }
  .band {
    flex: none;
    display: flex;
    align-items: center;
    gap: var(--space-3);
    height: 44px;
    padding-left: var(--space-4);
    color: var(--color-text);
  }
  .heading {
    flex: 1;
    min-width: 0;
    font: var(--font-serial);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .serial {
    color: var(--color-text-muted);
  }
  .close {
    flex: none;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--color-text-muted);
  }
  .close :global(svg) {
    width: 18px;
    height: 18px;
  }
  .body {
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: var(--space-3) var(--space-4) var(--space-4);
    /* rows scrolling through the padding fade under the band and the ticket's foot instead of cutting off */
    mask-image: linear-gradient(transparent, black var(--space-3), black calc(100% - var(--space-4)), transparent);
  }
</style>

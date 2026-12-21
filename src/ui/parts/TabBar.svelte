<!-- The app's four tabs at the foot, iOS style: frosted, above the home indicator. The ink bar slides to the tab
     that is showing. -->
<script lang="ts">
  import {TABS, showTab, tabs, type TabName} from '../../app/navigation.svelte.ts';
  import Icon from './Icon.svelte';
  import type {IconName} from './icons.ts';

  const ICONS: Record<TabName, IconName> = {route: 'route', map: 'map', lists: 'checklist', story: 'book'};
  const activeIndex = $derived(TABS.findIndex((tab) => tab.name === tabs.current));
</script>

<nav class="tabBar" aria-label="Sections" style:--active={activeIndex}>
  <span class="ink" aria-hidden="true"></span>
  {#each TABS as tab (tab.name)}
    <button
      class={['tab', tab.name === tabs.current && 'current']}
      id="tab-{tab.name}"
      aria-current={tab.name === tabs.current ? 'page' : undefined}
      onclick={() => showTab(tab.name)}
    >
      <Icon name={ICONS[tab.name]} />
      <span class="label">{tab.label}</span>
    </button>
  {/each}
</nav>

<style>
  .tabBar {
    position: fixed;
    /* inside the app's column in a desktop window (kit.css) */
    inset: auto var(--app-inline-inset) 0;
    z-index: 50;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    padding: 0 var(--safe-right) max(var(--safe-bottom), 12px) var(--safe-left);
    background: color-mix(in srgb, var(--color-background) 78%, transparent);
    -webkit-backdrop-filter: blur(20px) saturate(1.4);
    backdrop-filter: blur(20px) saturate(1.4);
    box-shadow: inset 0 0.5px 0 var(--color-line-strong);
    view-transition-name: tab-bar;
  }
  /* through a screen change the bar holds still and stays live (its ink slides, its labels recolor), instead of a
     cross fade with a ghost of the old ink; only on its way in or out (the celebration has none) does it fade */
  :global(::view-transition-group(tab-bar)),
  :global(::view-transition-new(tab-bar)) {
    animation: none;
  }
  /* Chromium carries the bar's backdrop blur onto its group, live for the whole change: leaving for the celebration
     it would blur the screen sliding in under where the bar was. Without it the bar is solid stock while a screen
     changes (kit/motion.ts sets data-navigation), so nothing reads through it unblurred */
  :global(::view-transition-group(tab-bar)) {
    backdrop-filter: none;
  }
  :global(html[data-navigation]) .tabBar {
    background: var(--color-background);
  }
  :global(::view-transition-old(tab-bar)) {
    display: none;
  }
  :global(::view-transition-old(tab-bar):only-child) {
    display: block;
    animation: var(--duration-fast) var(--ease-out) both kitFadeOut;
  }
  :global(::view-transition-new(tab-bar):only-child) {
    animation: var(--duration-fast) var(--ease-out) both kitFadeIn;
  }
  .ink {
    position: absolute;
    top: 0;
    left: var(--safe-left);
    width: calc((100% - var(--safe-left) - var(--safe-right)) / 4);
    height: 3px;
    display: flex;
    justify-content: center;
    /* one tab's width per step: a transform, so the slide never lays the bar out again */
    transform: translateX(calc(100% * var(--active)));
    transition: transform var(--duration-base) var(--ease-out);
  }
  .ink::after {
    content: '';
    width: 28px;
    height: 3px;
    border-radius: 0 0 var(--radius-2xs) var(--radius-2xs);
    background: var(--color-accent);
  }
  .tab {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    height: var(--tab-bar-height);
    border: 0;
    background: transparent;
    color: var(--color-text-faint);
    transition: color var(--duration-fast) var(--ease-out);
  }
  .tab.current {
    color: var(--color-text);
  }
  .label {
    font: 600 var(--font-size-caption) / 1 var(--font-family-text);
    letter-spacing: 0.01em;
  }
</style>

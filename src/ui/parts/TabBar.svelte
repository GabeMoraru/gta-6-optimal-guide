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
    inset: auto 0 0;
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
  .ink {
    position: absolute;
    top: 0;
    left: calc(var(--safe-left) + (100% - var(--safe-left) - var(--safe-right)) / 4 * var(--active));
    width: calc((100% - var(--safe-left) - var(--safe-right)) / 4);
    height: 3px;
    display: flex;
    justify-content: center;
    transition: left var(--duration-base) var(--ease-spring);
  }
  .ink::after {
    content: '';
    width: 28px;
    height: 3px;
    border-radius: 0 0 3px 3px;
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
    font: 600 11px/1 var(--font-family-text);
    letter-spacing: 0.01em;
  }
</style>

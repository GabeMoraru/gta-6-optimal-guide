<!-- The app shell: the screen on top of the navigator's stack, the tab bar, the open sheets and the toast. -->
<script lang="ts">
  import {navigator} from './app/navigation.svelte.ts';
  import SheetHost from './kit/ui/SheetHost.svelte';
  import ToastHost from './kit/ui/ToastHost.svelte';
  import TabBar from './ui/parts/TabBar.svelte';
  import ChapterDoneScreen from './ui/screens/ChapterDoneScreen.svelte';
  import ChapterScreen from './ui/screens/ChapterScreen.svelte';
  import ChecklistsTab from './ui/screens/ChecklistsTab.svelte';
  import MapTab from './ui/screens/MapTab.svelte';
  import RouteTab from './ui/screens/RouteTab.svelte';
  import SetScreen from './ui/screens/SetScreen.svelte';
  import StepScreen from './ui/screens/StepScreen.svelte';
  import StoryTab from './ui/screens/StoryTab.svelte';
  import TrophiesScreen from './ui/screens/TrophiesScreen.svelte';

  const route = $derived(navigator.current);
</script>

{#if route.screen === 'tab'}
  {#if route.tab === 'route'}
    <RouteTab />
  {:else if route.tab === 'map'}
    <MapTab focusStepId={route.focusStepId} focusCollectibleId={route.focusCollectibleId} />
  {:else if route.tab === 'lists'}
    <ChecklistsTab />
  {:else}
    <StoryTab />
  {/if}
{:else if route.screen === 'step'}
  {#key route.stepId}<StepScreen stepId={route.stepId} />{/key}
{:else if route.screen === 'chapter'}
  <ChapterScreen chapterKey={route.chapterKey} />
{:else if route.screen === 'set'}
  <SetScreen setId={route.setId} />
{:else if route.screen === 'trophies'}
  <TrophiesScreen />
{:else}
  <ChapterDoneScreen chapter={route.chapter} />
{/if}

<!-- the celebration is full screen: no tabs -->
{#if route.screen !== 'chapterDone'}<TabBar />{/if}
<SheetHost />
<ToastHost />

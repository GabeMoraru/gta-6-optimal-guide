<!-- Guide text as the owner likes it: one line as a sentence, several as bullets, a route ("→") as numbered steps. -->
<script lang="ts">
  import Rich from '../Rich.svelte';

  let {items, ordered = false, ownerId}: {items: string[]; ordered?: boolean; ownerId: string} = $props();
</script>

{#if items.length === 1}
  <p class="single"><Rich text={items[0]} {ownerId} /></p>
{:else if ordered}
  <ol class="bullets">
    {#each items as item, index (index)}<li><Rich text={item} {ownerId} /></li>{/each}
  </ol>
{:else}
  <ul class="bullets">
    {#each items as item, index (index)}<li><Rich text={item} {ownerId} /></li>{/each}
  </ul>
{/if}

<style>
  .single {
    margin: 0;
    font: var(--font-callout);
    line-height: 1.45;
  }
</style>

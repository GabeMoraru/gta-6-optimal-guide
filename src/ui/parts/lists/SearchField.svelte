<!-- The one search field of a checklist screen: a magnifier, the field, and a clear button that pops in once there is
     something to clear. -->
<script lang="ts">
  import {popIn, popOut} from '../../../kit/transitions.ts';
  import Icon from '../Icon.svelte';

  let {query = $bindable(''), placeholder, label}: {query?: string; placeholder: string; label: string} = $props();
  let input: HTMLInputElement;
</script>

<div class="search">
  <span class="glass" aria-hidden="true"><Icon name="search" /></span>
  <input
    bind:this={input}
    bind:value={query}
    class="field"
    type="search"
    enterkeyhint="search"
    autocomplete="off"
    spellcheck="false"
    aria-label={label}
    {placeholder}
  />
  {#if query}
    <button
      class="clear"
      aria-label="Clear search"
      in:popIn
      out:popOut
      onclick={() => {
        query = '';
        input.focus();
      }}
    >
      <Icon name="close" />
    </button>
  {/if}
</div>

<style>
  .search {
    position: relative;
    margin: var(--space-4) 0 var(--space-2);
  }
  .glass {
    position: absolute;
    left: var(--space-3);
    top: 50%;
    translate: 0 -50%;
    color: var(--color-text-faint);
    pointer-events: none;
  }
  .glass :global(svg) {
    width: 18px;
    height: 18px;
  }
  .field {
    padding-left: 40px;
    padding-right: 48px;
    font: var(--font-body);
    color: var(--color-text);
  }
  .field:placeholder-shown {
    padding-right: var(--space-4);
  }
  .field::-webkit-search-cancel-button {
    display: none;
  }
  .clear {
    position: absolute;
    right: 0;
    top: 50%;
    translate: 0 -50%;
    display: grid;
    place-items: center;
    width: var(--tap-min);
    height: var(--tap-min);
    border: 0;
    background: transparent;
    color: var(--color-text-muted);
  }
  .clear :global(svg) {
    width: 18px;
    height: 18px;
  }
</style>

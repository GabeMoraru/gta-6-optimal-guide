<!-- Guide text drawn as runs: lead-in labels ("Clues:") in ink, codes (keypad numbers, passwords) as serial numerals,
     story outcomes under foil. `ownerId` picks the extra spoiler patterns for its step, trophy or set. -->
<script lang="ts">
  import {textRuns} from '../../model/text.ts';
  import Foil from './Foil.svelte';

  let {text, ownerId, emphasis = true}: {text: string; ownerId: string; emphasis?: boolean} = $props();
  const runs = $derived(textRuns(text, ownerId, {emphasis}));
</script>

{#each runs as run, index (index)}{#if run.spoiler}<Foil
      text={run.text}
      spoilerKey="{ownerId}:{run.text}"
    />{:else if run.kind === 'lead'}<strong class="lead">{run.text}</strong>{:else if run.kind === 'code'}<strong
      class="code"
    >
      {run.text}
    </strong>{:else}{run.text}{/if}{/each}

<style>
  .lead {
    font-weight: 650;
    color: var(--color-text);
  }
  .code {
    padding: 0 3px;
    border-radius: var(--radius-xs);
    font: 800 1.05em/1 var(--font-family-display);
    letter-spacing: 0.04em;
    color: var(--color-accent);
    background: color-mix(in srgb, var(--color-accent) 12%, transparent);
  }
</style>

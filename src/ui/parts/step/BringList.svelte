<!-- What to bring, each item a check the player ticks as they pack (saved per step). "Nothing" stays a plain line. -->
<script lang="ts">
  import {progressDocument, toggleBringItem} from '../../../app/progress.svelte.ts';
  import {pulse} from '../../../kit/transitions.ts';
  import type {Step} from '../../../model/guide.ts';
  import Rich from '../Rich.svelte';

  let {step}: {step: Step} = $props();
  const packed = $derived(progressDocument.value.bring[step.id] ?? {});
  const packedCount = $derived(step.bring.filter((_, index) => packed[index]).length);
  const nothing = $derived(step.bring.length === 1 && /^Nothing/.test(step.bring[0]));
</script>

{#if step.bring.length}
  <section>
    <h2 class="sectionLabel">
      Bring{#if !nothing}<span class="count" {@attach pulse(packedCount)}>{packedCount}/{step.bring.length}</span>{/if}
    </h2>
    {#if nothing}
      <p class="nothing"><Rich text={step.bring[0]} ownerId={step.id} /></p>
    {:else}
      <ul class="bringList">
        {#each step.bring as item, index (index)}
          <li>
            <button
              class={['check', 'bringRow', packed[index] && 'packed']}
              aria-pressed={!!packed[index]}
              onclick={() => toggleBringItem(step.id, index)}
            >
              <span class="box" {@attach pulse(!!packed[index])}>
                <svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
              </span>
              <span class="item"><Rich text={item} ownerId={step.id} /></span>
            </button>
          </li>
        {/each}
      </ul>
    {/if}
  </section>
{/if}

<style>
  .nothing {
    margin: 0;
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .bringList {
    margin: 0;
    padding: 0;
    list-style: none;
    border-radius: var(--radius-large);
    background: var(--color-surface);
    overflow: hidden;
  }
  .bringList li + li {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .check.bringRow {
    display: flex;
    justify-content: flex-start;
    gap: var(--space-3);
    width: 100%;
    height: auto;
    min-height: 52px;
    padding: var(--space-2) var(--space-4) var(--space-2) var(--space-3);
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .bringRow:active {
    background: var(--color-surface-pressed);
  }
  .bringRow .box {
    flex: none;
  }
  .item {
    font: var(--font-callout);
    line-height: 1.4;
    color: var(--color-text);
    transition: color var(--duration-base) var(--ease-out);
  }
  .packed .item {
    color: var(--color-text-faint);
    text-decoration: line-through;
    text-decoration-color: color-mix(in srgb, var(--color-success) 60%, transparent);
  }
</style>

<!-- How to play it: the approach in the order a run goes (in, through, loot, out), then what to avoid and what to do
     if it goes loud, in coral. -->
<script lang="ts">
  import type {Step} from '../../../model/guide.ts';
  import {toBullets} from '../../../model/text.ts';
  import type {Approach} from '../../../model/types.ts';
  import Bullets from './Bullets.svelte';

  let {step}: {step: Step} = $props();
  const FIELDS: [key: keyof Approach, label: string, warning: boolean][] = [
    ['entry', 'Enter from', false],
    ['route', 'Route', false],
    ['loot', 'Loot', false],
    ['escape', 'Get out', false],
    ['avoid', 'Avoid', true],
    ['loud', 'If it goes loud', true],
  ];
  const fields = $derived(
    FIELDS.filter(([key]) => step.approach?.[key]).map(([key, label, warning]) => ({
      key,
      label,
      warning,
      ...toBullets(step.approach![key]!),
    })),
  );
</script>

{#if fields.length}
  <section>
    <h2 class="sectionLabel">Approach</h2>
    <div class="approach ticket">
      {#each fields as field (field.key)}
        <div class={['approachField', field.warning && 'warning']}>
          <h3>{field.label}</h3>
          <Bullets items={field.items} ordered={field.ordered} ownerId={step.id} />
        </div>
      {/each}
    </div>
  </section>
{/if}

<style>
  .approach {
    display: grid;
    padding: 0 var(--space-4);
  }
  .approachField {
    padding: var(--space-3) 0 var(--space-4);
  }
  .approachField + .approachField {
    box-shadow: 0 -0.5px 0 var(--color-line);
  }
  h3 {
    margin: 0 0 var(--space-2);
    font: 800 15px/1 var(--font-family-display);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-accent);
  }
  .warning h3 {
    color: var(--color-missable);
  }
</style>

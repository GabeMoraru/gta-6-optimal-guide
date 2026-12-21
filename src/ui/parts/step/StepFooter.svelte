<!-- The step's foot: where its facts come from (quiet links), a video search, and the steps before and after it in
     play order. The tapped neighbour's title morphs into the next screen's title (named only on tap: at rest it would
     pair with the previous screen's title on the way in and fly across the screen). -->
<script lang="ts">
  import {STEPS, type Step} from '../../../model/guide.ts';
  import {maskSpoilers} from '../../../model/text.ts';
  import Icon from '../Icon.svelte';
  import {openStepFromTitle} from '../transitionNames.ts';

  let {step}: {step: Step} = $props();
  const sources = $derived(
    step.src.flatMap((url) => {
      try {
        return [{url, host: new URL(url).hostname.replace(/^www\./, '')}];
      } catch {
        return [];
      }
    }),
  );
  const videoUrl = $derived(
    'https://www.youtube.com/results?search_query=' +
      encodeURIComponent('GTA 6 ' + step.t.replace(/[⏳:→·]/g, ' ').replace(/\s+/g, ' ')),
  );
  const neighbours = $derived(
    [
      {step: STEPS[step.index - 1], label: 'Previous', id: 'previousStep'},
      {step: STEPS[step.index + 1], label: 'Next', id: 'nextStep'},
    ].filter((neighbour) => neighbour.step),
  );
</script>

<footer class="stepFooter">
  <h2 class="sectionLabel">
    Sources{#if step.unv}<span class="count">single source: verify in game</span>{/if}
  </h2>
  <div class="sources">
    {#each sources as source (source.url)}
      <a href={source.url} target="_blank" rel="noopener">{source.host}</a>
    {/each}
    <a class="video" href={videoUrl} target="_blank" rel="noopener"><Icon name="external" />Video search</a>
  </div>

  <nav class="pager" aria-label="Neighbouring steps">
    {#each neighbours as neighbour (neighbour.id)}
      <button
        class={['neighbour', neighbour.id]}
        id={neighbour.id}
        onclick={(event) => openStepFromTitle(event.currentTarget.querySelector('.title'), neighbour.step.id)}
      >
        <span class="direction">
          {#if neighbour.id === 'previousStep'}<span class="flip"><Icon name="chevron" /></span>{/if}{neighbour.label}
          <span class="serial">
            No. {String(neighbour.step.index + 1).padStart(3, '0')}
          </span>{#if neighbour.id === 'nextStep'}<Icon name="chevron" />{/if}
        </span>
        <span class="title">
          {maskSpoilers(neighbour.step.t, neighbour.step.id)}
        </span>
      </button>
    {/each}
  </nav>
</footer>

<style>
  .stepFooter {
    margin-top: var(--space-6);
  }
  .sources {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  .sources a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 var(--space-3);
    border-radius: var(--radius-pill);
    font: var(--font-footnote);
    color: var(--color-text-muted);
    text-decoration: none;
    box-shadow: inset 0 0 0 1px var(--color-line-strong);
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .sources a:active {
    background: var(--color-surface-pressed);
  }
  .sources :global(svg) {
    width: 15px;
    height: 15px;
  }
  .pager {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-2);
    margin-top: var(--space-6);
  }
  .neighbour {
    display: grid;
    align-content: start;
    gap: 6px;
    min-height: 84px;
    padding: var(--space-3);
    border: 0;
    border-radius: var(--radius-large);
    background: var(--color-surface);
    box-shadow: var(--shadow-raised);
    text-align: left;
    transition: background-color var(--duration-fast) var(--ease-out);
  }
  .neighbour:active {
    background: var(--color-surface-pressed);
  }
  .nextStep {
    grid-column: 2;
    text-align: right;
  }
  /* at a larger text size the serial drops under the label whole, never split as NO. / 063 */
  .direction {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px;
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .nextStep .direction {
    justify-content: flex-end;
  }
  .direction .serial {
    white-space: nowrap;
    font-size: var(--font-size-display-xs);
    color: var(--color-text-faint);
  }
  .direction :global(svg) {
    width: 14px;
    height: 14px;
  }
  .flip {
    display: inline-grid;
    transform: scaleX(-1);
  }
  .title {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
    font: var(--font-callout);
    font-weight: 600;
    color: var(--color-text);
    overflow-wrap: anywhere;
  }
</style>

<!-- One balance the player types in ("$75k", "1.2m", "150,000"): saved as they type when it reads as money, an inline
     error when it doesn't, tidied to dollars when they leave the field. -->
<script lang="ts">
  import {progressDocument, setBalance} from '../../../app/progress.svelte.ts';
  import {rise} from '../../../kit/transitions.ts';
  import {formatMoney, parseMoney} from '../../../model/money.ts';

  let {account, label}: {account: 'savings' | 'checking'; label: string} = $props();

  const formatted = (amount: number | null) => (amount == null ? '' : formatMoney(amount));
  // svelte-ignore state_referenced_locally
  let typedText = $state(formatted(progressDocument.value.money[account]));
  let invalid = $state(false);
  let focused = $state(false);
  // a change from elsewhere (restore, sync) shows when the player isn't typing
  $effect(() => {
    const saved = progressDocument.value.money[account];
    if (!focused) typedText = formatted(saved);
  });

  function onTyped() {
    const amount = parseMoney(typedText);
    invalid = Number.isNaN(amount);
    if (!invalid) setBalance(account, amount);
  }
  function onLeft() {
    focused = false;
    if (!invalid) typedText = formatted(progressDocument.value.money[account]);
  }
</script>

<label class="moneyField">
  <span class="label">{label}</span>
  <input
    class="field serial"
    type="text"
    inputmode="decimal"
    autocomplete="off"
    placeholder="e.g. 75k"
    id="money-{account}"
    aria-invalid={invalid}
    aria-describedby={invalid ? `money-${account}-error` : undefined}
    bind:value={typedText}
    oninput={onTyped}
    onfocus={() => (focused = true)}
    onblur={onLeft}
  />
</label>
{#if invalid}
  <p class="error" id="money-{account}-error" transition:rise>Not an amount. Try 75k, 1.2m or 150,000.</p>
{/if}

<style>
  .moneyField {
    display: grid;
    gap: var(--space-1);
  }
  .label {
    font: var(--font-caption);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }
  .field {
    font-size: var(--font-size-display-l);
    color: var(--color-money);
  }
  /* not an amount: no money ink */
  .field[aria-invalid='true'] {
    color: var(--color-text);
    box-shadow: inset 0 0 0 2px var(--color-danger);
  }
  .error {
    margin: var(--space-1) 0 0;
    font: var(--font-footnote);
    color: var(--color-danger);
  }
</style>

<!-- Money: the two balances, what Family Savings unlocks on the way to $2M, and the fees the story makes you pay from
     checking (paid once their step is done). -->
<script lang="ts">
  import {openStep} from '../../../app/navigation.svelte.ts';
  import {isStepDone, progressDocument} from '../../../app/progress.svelte.ts';
  import {reveal as revealList} from '../../../kit/transitions.ts';
  import {CHEATSHEET} from '../../../model/guide.ts';
  import {formatMoneyShort, MONEY_GATES, SAVINGS_PERKS} from '../../../model/money.ts';
  import Icon from '../Icon.svelte';
  import Rich from '../Rich.svelte';
  import MoneyField from './MoneyField.svelte';

  const money = $derived(progressDocument.value.money);
  const fractionOf = (balance: number | null, target: number) => Math.min(1, (balance ?? 0) / target);

  const perks = $derived(
    SAVINGS_PERKS.map(([amount, perk]) => ({amount, perk, reached: (money.savings ?? 0) >= amount})),
  );
  const gates = $derived(
    MONEY_GATES.map((gate) => ({
      ...gate,
      paid: isStepDone(gate.stepId),
      covered: (money.checking ?? 0) >= gate.amount,
    })),
  );
  const gatesPaid = $derived(gates.filter((gate) => gate.paid).length);
  // the finale's money rule lives in the cheat sheet's "Money gates" card
  const finaleNote = CHEATSHEET.find((card) => card.h === 'Money gates')?.rows.find(
    ([label]) => label === 'Finale',
  )?.[1];
</script>

<div class="fields">
  <div><MoneyField account="savings" label="Family Savings" /></div>
  <div><MoneyField account="checking" label="Checking" /></div>
</div>

<h2 class="sectionLabel">
  Savings perks<span class="count">{perks.filter((each) => each.reached).length}/{SAVINGS_PERKS.length}</span>
</h2>
<ul class="ladder ticket" {@attach revealList}>
  {#each perks as { amount, perk, reached } (amount)}
    <li class={['rung', reached && 'reached']}>
      <span class="amount serial">{formatMoneyShort(amount)}</span>
      <span class="body">
        <span class="what">
          {perk}{#if reached}<span class="tick"><Icon name="check" /></span>{/if}
        </span>
        <span class="meter" style:--fraction={fractionOf(money.savings, amount)} style:--meter-ink="var(--color-money)">
          <span></span>
        </span>
      </span>
    </li>
  {/each}
</ul>

<h2 class="sectionLabel">Fees from checking<span class="count">{gatesPaid}/{MONEY_GATES.length} paid</span></h2>
<ul class="ladder ticket" {@attach revealList}>
  {#each gates as gate (gate.stepId)}
    <li class={['rung', (gate.paid || gate.covered) && 'reached']}>
      <span class="amount serial">{formatMoneyShort(gate.amount)}</span>
      <span class="body">
        <button class="gate" onclick={() => openStep(gate.stepId)}>{gate.label}<Icon name="chevron" /></button>
        {#if gate.paid}
          <span class="tag done">Paid</span>
        {:else}
          <span class="meter" style:--fraction={fractionOf(money.checking, gate.amount)}><span></span></span>
        {/if}
      </span>
    </li>
  {/each}
</ul>
{#if finaleNote}<p class="finale"><Rich text="Finale: {finaleNote}" ownerId="sheet" /></p>{/if}

<style>
  .fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--space-3);
    align-items: start;
  }
  .ladder {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .rung {
    display: flex;
    align-items: center;
    gap: var(--space-3);
    min-height: 56px;
    padding: var(--space-2) var(--space-4) var(--space-2) 0;
  }
  .rung + .rung {
    box-shadow: inset 0 0.5px 0 var(--color-line);
  }
  .amount {
    flex: none;
    width: 64px;
    text-align: right;
    font-size: 18px;
    color: var(--color-text-faint);
  }
  .reached .amount {
    color: var(--color-money);
  }
  .body {
    flex: 1;
    min-width: 0;
    display: grid;
    gap: 6px;
  }
  .what {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font: var(--font-callout);
  }
  .tick {
    display: grid;
    color: var(--color-success);
  }
  .tick :global(svg) {
    width: 16px;
    height: 16px;
    stroke-width: 3;
  }
  .gate {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 44px;
    margin: -8px 0;
    padding: 0;
    border: 0;
    background: none;
    font: var(--font-callout);
    color: var(--color-text);
    text-align: left;
  }
  .gate :global(svg) {
    width: 14px;
    height: 14px;
    color: var(--color-text-faint);
  }
  .body .tag {
    justify-self: start;
  }
  .finale {
    margin: var(--space-3) 0 0;
    font: var(--font-footnote);
    color: var(--color-text-muted);
  }
</style>

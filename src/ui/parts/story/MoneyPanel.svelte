<!-- Money: the two balances, what Family Savings unlocks on the way to $2M (one track, a tick per perk, then the perks
     as a list), and the fees the story makes you pay from checking (paid once their step is done). -->
<script lang="ts">
  import {openStep} from '../../../app/navigation.svelte.ts';
  import {isStepDone, progressDocument} from '../../../app/progress.svelte.ts';
  import {reveal as revealList} from '../../../kit/transitions.ts';
  import {CHEATSHEET} from '../../../model/guide.ts';
  import {formatMoneyShort, MONEY_GATES, SAVINGS_PERKS, savingsTrackFraction} from '../../../model/money.ts';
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
<div class="perks ticket">
  <div class="track" aria-hidden="true">
    <span class="meter" style:--fraction={savingsTrackFraction(money.savings)} style:--meter-ink="var(--color-money)">
      <span></span>
    </span>
    {#each perks as { amount, reached }, index (amount)}
      <span class={['trackTick', reached && 'reached']} style:--at={(index + 1) / perks.length}></span>
    {/each}
  </div>
  <ul class="perkList" {@attach revealList}>
    {#each perks as { amount, perk, reached } (amount)}
      <li class={['perk', reached && 'reached']}>
        <span class="amount serial">{formatMoneyShort(amount)}</span>
        <span class="what">{perk}</span>
        {#if reached}<span class="tick"><Icon name="check" /></span>{/if}
      </li>
    {/each}
  </ul>
</div>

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
          <span
            class="meter"
            style:--fraction={fractionOf(money.checking, gate.amount)}
            style:--meter-ink="var(--color-money)"
          >
            <span></span>
          </span>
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
  .perks {
    display: grid;
    gap: var(--space-3);
    padding: var(--space-4);
  }
  /* one savings track; each perk's tick sits at an equal step along it */
  .track {
    position: relative;
    display: grid;
    align-items: center;
    height: 14px;
  }
  .track .meter {
    height: 8px;
    border-radius: var(--radius-xs);
  }
  .trackTick {
    position: absolute;
    left: calc(var(--at) * 100%);
    width: 2px;
    height: 14px;
    translate: -100% 0;
    border-radius: var(--radius-2xs);
    background: var(--color-text-faint);
    transition: background-color var(--duration-base) var(--ease-out);
  }
  .trackTick.reached {
    background: var(--color-background);
  }
  .perkList {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .perk {
    display: flex;
    align-items: baseline;
    gap: var(--space-3);
    font: var(--font-callout);
    color: var(--color-text-muted);
  }
  .perk.reached {
    color: var(--color-text);
  }
  .perk .amount {
    width: 48px;
    font-size: var(--font-size-display-s);
  }
  .perk .what {
    flex: 1;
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
    font-size: var(--font-size-display-m);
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
  .tick {
    display: grid;
    align-self: center;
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

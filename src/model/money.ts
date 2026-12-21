/* Money the story asks for (payments that gate missions) and Family Savings milestones (the $2M best ending). */
import {STEP_BY_ID} from './guide.ts';

export interface MoneyGate {
  stepId: string;
  amount: number;
  label: string;
}
/** mandatory payments, paid from checking */
export const MONEY_GATES: MoneyGate[] = [
  {stepId: 'lorena-1', amount: 5000, label: 'Lorena #1 (Ch3)'},
  {stepId: 'lorena-2', amount: 5000, label: 'Lorena #2 (Ch3)'},
  {stepId: 'abe-75', amount: 75000, label: "Abe's fee (Ch4)"},
  {stepId: 'abe-150', amount: 150000, label: "Abe's fee (Ch5)"},
].filter((gate) => STEP_BY_ID.has(gate.stepId));

/** what Family Savings unlocks at each balance */
export const SAVINGS_PERKS: [amount: number, perk: string][] = [
  [5000, '$2,000 interest'],
  [10000, '20% off RydeMe'],
  [100000, '20% off garages'],
  [500000, '10% off liveries'],
  [1000000, 'Counts toward 100%'],
  [2000000, 'Best ending'],
];
export const BEST_ENDING_SAVINGS = 2_000_000;
/** where a savings balance sits on the perk track: each perk an equal step along it (on a linear $2M scale the $5k,
    $10k and $100k perks would crowd into the first twentieth) */
export function savingsTrackFraction(savings: number | null): number {
  const balance = savings ?? 0;
  let previousAmount = 0;
  for (const [index, [amount]] of SAVINGS_PERKS.entries()) {
    if (balance < amount)
      return (index + (balance - previousAmount) / (amount - previousAmount)) / SAVINGS_PERKS.length;
    previousAmount = amount;
  }
  return 1;
}

/** "$75k", "1.2m", "150,000" → a number; empty → null; anything else → NaN */
export function parseMoney(text: string): number | null {
  const cleaned = text
    .trim()
    .toLowerCase()
    .replace(/[$,\s]/g, '');
  if (!cleaned) return null;
  const match = /^(\d+(?:\.\d+)?)([km])?$/.exec(cleaned);
  if (!match) return NaN;
  const multiplier = match[2] === 'k' ? 1e3 : match[2] === 'm' ? 1e6 : 1;
  return Math.round(Number(match[1]) * multiplier);
}

const WHOLE_DOLLARS = new Intl.NumberFormat('en-US', {style: 'currency', currency: 'USD', maximumFractionDigits: 0});
export const formatMoney = (amount: number) => WHOLE_DOLLARS.format(amount);
/** $2.0M, $150k, $900 */
export function formatMoneyShort(amount: number) {
  if (amount >= 1e6) return '$' + (amount / 1e6).toFixed(amount % 1e6 ? 1 : 0) + 'M';
  if (amount >= 1e3) return '$' + Math.round(amount / 1e3) + 'k';
  return '$' + amount;
}

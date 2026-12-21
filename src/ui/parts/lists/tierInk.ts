/* Each trophy tier's ink (theme tokens): Platinum Lucia cyan, Gold sun yellow, Silver print grey, Bronze Jason orange. */
import type {TrophyTier} from '../../../model/types.ts';

export const TIER_INK: Record<TrophyTier, string> = {
  Platinum: 'var(--color-lucia)',
  Gold: 'var(--color-accent)',
  Silver: 'var(--color-text-muted)',
  Bronze: 'var(--color-jason)',
};

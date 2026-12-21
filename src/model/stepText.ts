/* A step's tips as bullets: one per sentence, but a piece that starts in lower case ("incl. side rooms", the half after
   a semicolon) stays with the sentence before it. Pure. */
import {splitSentences} from './text.ts';

export function tipBullets(tips: string[]): string[] {
  const bullets: string[] = [];
  for (const sentence of tips.flatMap(splitSentences)) {
    const last = bullets.length - 1;
    if (last >= 0 && /^[a-z]/.test(sentence)) bullets[last] += (/\.$/.test(bullets[last]) ? ' ' : '; ') + sentence;
    else bullets.push(sentence);
  }
  return bullets.map((bullet) => bullet.replace(/\.$/, ''));
}

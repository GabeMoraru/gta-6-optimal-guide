/* Guide text → what the screen draws: bullets from sentences and "→" sequences, and runs of text marked as spoiler
   (story outcomes, hidden until scratched), lead-in labels ("Clues:") or codes (keypad numbers, passwords). */
import spoilersData from './data/spoilers.json' with {type: 'json'};
import type {SpoilerRules} from './types.ts';

export type RunKind = 'plain' | 'lead' | 'code';
export interface TextRun {
  text: string;
  kind: RunKind;
  spoiler: boolean;
}

const SPOILER_RULES = spoilersData.spoilers as unknown as SpoilerRules;
const toGlobalRegex = ([source, flags]: [string, string]) =>
  new RegExp(source, flags.includes('g') ? flags : flags + 'g');
const GLOBAL_PATTERNS = (SPOILER_RULES['*'] ?? []).map(toGlobalRegex);
const patternCache = new Map<string, RegExp[]>();
function spoilerPatternsFor(ownerId: string) {
  let patterns = patternCache.get(ownerId);
  if (!patterns) {
    patterns = [...(SPOILER_RULES[ownerId] ?? []).map(toGlobalRegex), ...GLOBAL_PATTERNS];
    patternCache.set(ownerId, patterns);
  }
  return patterns;
}

/** [start, end) ranges of `text` that give away a story outcome, merged */
export function spoilerRanges(text: string, ownerId: string): [number, number][] {
  const ranges: [number, number][] = [];
  for (const pattern of spoilerPatternsFor(ownerId)) {
    pattern.lastIndex = 0;
    for (const match of text.matchAll(pattern)) if (match[0]) ranges.push([match.index, match.index + match[0].length]);
  }
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
    else merged.push([...range]);
  }
  return merged;
}
export const hasSpoiler = (text: string, ownerId: string) => spoilerRanges(text, ownerId).length > 0;
/** the text with each spoiler replaced by "[spoiler]" (labels, accessibility text) */
export function maskSpoilers(text: string, ownerId: string) {
  let masked = '',
    at = 0;
  for (const [start, end] of spoilerRanges(text, ownerId)) {
    masked += text.slice(at, start) + '[spoiler]';
    at = end;
  }
  return masked + text.slice(at);
}

const LEAD_IN = /^([^:]{2,42}?):\s/;
const PASSWORD = /(password\s+)([A-Za-z0-9]+)/gi;
// a standalone 4–5 digit number (a keypad code), not money, a distance, a duration or a percentage
const CODE_NUMBER = /(^|[^$\d,.\w-])(\d{4,5})(?![\d,%]|\s?(?:m\b|km|ft|s\b))/g;

/** splits `text` into runs: lead-in label, codes, and spoiler ranges (`ownerId` picks its extra patterns) */
export function textRuns(text: string, ownerId: string, {emphasis = true} = {}): TextRun[] {
  const kinds: RunKind[] = Array.from({length: text.length}, () => 'plain');
  if (emphasis) {
    const lead = LEAD_IN.exec(text);
    if (lead && !/\d{3,}|https?/.test(lead[1])) kinds.fill('lead', 0, lead[1].length + 1);
    for (const match of text.matchAll(PASSWORD))
      kinds.fill('code', match.index + match[1].length, match.index + match[0].length);
    for (const match of text.matchAll(CODE_NUMBER))
      kinds.fill('code', match.index + match[1].length, match.index + match[0].length);
  }
  const spoiler = Array.from({length: text.length}, () => false);
  for (const [start, end] of spoilerRanges(text, ownerId)) spoiler.fill(true, start, end);
  const runs: TextRun[] = [];
  for (let index = 0; index < text.length; index++) {
    const last = runs[runs.length - 1];
    if (last && last.kind === kinds[index] && last.spoiler === spoiler[index]) last.text += text[index];
    else runs.push({text: text[index], kind: kinds[index], spoiler: spoiler[index]});
  }
  return runs;
}

const ABBREVIATIONS = /(?:\b[A-Z]|\bCo|\bDr|\bMr|\bMs|\bSt|\bMt|\bvs|\be\.g|\bi\.e|\bT\.H|\bapprox|\bincl|\betc)\.$/;
/** sentences, keeping abbreviations ("St.") and parentheses together */
export function splitSentences(text: string): string[] {
  const parts: string[] = [];
  let buffer = '';
  for (const piece of text.split(/(?<=[.!;])\s+/)) {
    // a piece starting in lower case continues the sentence before it ("incl. side rooms")
    if (!buffer && parts.length && /^[a-z]/.test(piece)) {
      parts[parts.length - 1] += ' ' + piece;
      continue;
    }
    buffer = buffer ? buffer + ' ' + piece : piece;
    const insideParentheses = (buffer.match(/\(/g) ?? []).length > (buffer.match(/\)/g) ?? []).length;
    if (!ABBREVIATIONS.test(buffer) && !insideParentheses) {
      parts.push(buffer);
      buffer = '';
    }
  }
  if (buffer) parts.push(buffer);
  return parts.map((part) => part.replace(/;$/, '').trim()).filter(Boolean);
}
const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** bullets from prose; `ordered` when the text is a "→" sequence (a route: numbered steps) */
export function toBullets(text: string, {listSeparator = false} = {}): {ordered: boolean; items: string[]} {
  if (!text) return {ordered: false, items: []};
  const isSequence = text.includes('→');
  const items: string[] = [];
  for (const sentence of splitSentences(text)) {
    const pieces = isSequence ? sentence.split(/\s*→\s*/) : listSeparator ? sentence.split(/\s+·\s+/) : [sentence];
    items.push(...pieces.map((piece) => piece.trim().replace(/\.$/, '')).filter(Boolean));
  }
  return {ordered: isSequence && items.length > 1, items: items.map(capitalise)};
}

/** every word of the query appears somewhere in the haystack (lowercase) */
export const matchesQuery = (haystack: string, query: string) =>
  query
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word));

import type { PatternResult } from '../shared/types';
import { Rational as R, ONE, ZERO } from './rational';

export interface Model {
  id: string;
  title: string;
  category: PatternResult['category'];
  latex: string | null;
  description: string;
  params: R[];
  p: number;
  v: number;
  future: TermStream;
  next: R[];
  steps?: string[];
  rows?: { label: string; known: R[]; future: R[] }[];
  // Fixed catalogues and digit rules can share a finite prefix with unrelated algebra.
  family?: string;
  digitRule?: boolean;
  note?: string;
}
export const differences = (a: R[]) => a.slice(1).map((x, i) => x.sub(a[i]));
export const small = (x: R, limit = 12, denominator = 6) =>
  x.abs().num <= BigInt(limit) && x.den <= BigInt(denominator);
export type TermStream = () => IterableIterator<R>;
const magnitudeLimit = 10n ** 500n;
export class DisplayLimit extends Error { }
export function checked(value: R) {
  if (value.num >= magnitudeLimit || value.num <= -magnitudeLimit || value.den >= magnitudeLimit)
    throw new DisplayLimit();
  return value;
}

export function formatTerm(term: R, decimal: boolean) {
  checked(term);
  const text = decimal ? term.decimal() : term.toString();
  if (text.includes('.') && text.replace(/[-.]/g, '').length > 500) throw new DisplayLimit();
  return text;
}

// The calculator consumes only the selected stream. The preview stops before
// an oversized term, leaving the rule available for queries inside its domain.
export function forecast(count: number, future: TermStream) {
  const next: R[] = [];
  try {
    for (const term of future()) {
      next.push(checked(term));
      if (next.length === count) break;
    }
  } catch (error) {
    if (!(error instanceof DisplayLimit)) throw error;
    return { next, future, note: '后续项超过 500 位安全展示上限。' };
  }
  return { next, future };
}
export function extend(a: R[], count: number, rule: (history: R[]) => R) {
  return forecast(count, function*() {
    const history = a.slice();
    while (true) {
      const term = rule(history);
      history.push(term);
      yield term;
    }
  });
}
export function indexed(start: number, count: number, term: (i: number) => R) {
  return forecast(count, function*() {
    for (let i = start; ; i++) yield term(i);
  });
}
export function expression(terms: [R, string][]) {
  let s = '';
  for (const [c, variable] of terms) {
    if (c.isZero()) continue;
    const magnitude = c.abs();
    const sign = c.num < 0n ? (s ? ' - ' : '-') : (s ? ' + ' : '');
    s += sign + (variable && magnitude.equals(ONE) ? '' : magnitude.toLatex()) + variable;
  }
  return s || ZERO.toString();
}

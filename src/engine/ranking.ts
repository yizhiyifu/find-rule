import type { PatternResult } from '../shared/types';
import { DisplayLimit, formatTerm, type Model } from './model';
import type { Rational } from './rational';

export function rank(models: Model[], n: number, count: number, decimal: boolean): PatternResult[] {
  const fmt = (x: Rational) => decimal ? x.decimal() : x.toString();
  function structuralCost(m: Model) {
    // A decimal digit operation requires decomposing and recombining the
    // digits on every step, even if it has no fitted coefficient.
    if (m.digitRule) return 7;
    if (m.id.startsWith('shift-')) return 1;
    if (m.category === 'transform') return 4;
    if (m.category === 'recurrence') return 3;
    return 0;
  }
  const score = (m: Model) => Math.round(100 * (2 * m.p + structuralCost(m)
    + m.params.reduce((s, x) => {
      const digits = String(x.abs().num);
      return s + 0.15 * (digits.length - 1) + 0.01 * Number(digits[0]) + (x.isInteger() ? 0 : 0.4 + 0.05 * String(x.den).length);
    }, 0)
    - Math.min(m.v, 10) * 0.08)) / 100;
  const sorted = models.filter(m => m.p < n && m.v >= 2)
    .sort((a, b) => score(a) - score(b));
  const unique = new Map<string, PatternResult>();
  for (const m of sorted) {
    // Algebraic candidates share a comparison horizon independent of the UI count.
    const key = (m.family ?? 'algebra') + '|' + m.next.slice(0, 16).join(',');
    const previous = unique.get(key);
    if (previous) {
      if (m.category === 'recurrence' && !previous.steps.includes(m.latex!)) previous.steps.push(m.latex!);
      if (!previous.derivationTable && m.rows) previous.derivationTable = table(m, previous.nextTerms.length);
      continue;
    }
    const nextTerms: string[] = [];
    let note = m.next.length < count ? m.note : undefined;
    for (const term of m.next.slice(0, count)) {
      try { nextTerms.push(formatTerm(term, decimal)); }
      catch (error) {
        if (!(error instanceof DisplayLimit)) throw error;
        note = '后续项超过 500 位安全展示上限。';
        break;
      }
    }
    unique.set(key, {
      id: m.id, title: m.title, category: m.category, confidence: 'verified',
      confidenceReason: '已知项全部符合，规则已核对 ' + m.v + ' 次。', mathExpressionLatex: m.latex,
      mathExpressionText: m.description, plainExplanation: m.description, nextTerms,
      nextTermsNote: note, verificationCount: m.v, parameterCount: m.p, complexityScore: score(m),
      steps: [m.description, ...(m.steps ?? [])], derivationTable: table(m, nextTerms.length)
    });
  }
  return [...unique.values()].slice(0, 8);

  function table(m: Model, length: number) {
    return m.rows ? {
      title: m.category === 'polynomial' ? '逐阶差分推演' : '变换推演', rows: m.rows.map(r => ({
        label: r.label, values: r.known.map(fmt), predictedValues: r.future.slice(0, length).map(fmt)
      }))
    } : undefined;
  }
}

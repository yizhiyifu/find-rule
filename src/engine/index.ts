import type { AnalysisOptions, AnalysisSummary, ParseInputResult, PatternResult, TermEvaluationResult } from '../shared/types';
import { checked, DisplayLimit, formatTerm } from './model';
import { Rational } from './rational';
import { polynomial } from './solvers/polynomialSolver';
import { exponential, simplePowers } from './solvers/exponentialSolver';
import { recurrence } from './solvers/recurrenceSolver';
import { alternating } from './solvers/alternatingSolver';
import { split } from './transforms/splitTransform';
import { offset } from './transforms/offsetTransform';
import { adjacent } from './transforms/adjacentTransform';
import { integerRecurrences } from './solvers/integerRecurrence';
import { integerFeatures } from './notable/integerFeatures';
import { consecutivePrimeSteps, notable } from './notable';
import { rank } from './ranking';
export type * from '../shared/types';

// Numeric callers may supply a finite value whose default JS spelling uses
// an exponent. Text entered by the user still follows the stricter grammar.
function inputToken(value: string | number) {
  if (typeof value === 'string') return value.trim();
  if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error('请输入有限数字。');
  const token = String(value);
  if (!token.includes('e')) return token;
  const [digits, exponent] = token.split('e');
  return Rational.fromString(digits).mul(new Rational(10n).powInt(Number(exponent))).decimal();
}
function read(tokens: string[]) {
  if (tokens.length > 50) throw new Error('单次最多支持分析 50 个数字');
  const values = tokens.map(t => {
    try { return Rational.fromString(t); }
    catch { throw new Error('无法识别的数字：“' + t + '”，请输入整数、小数或非零分母的分数'); }
  });
  if (values.length < 3) throw new Error('请至少输入 3 个有效数字（用空格或逗号隔开）');
  return { values, rawTokens: values.map((v, i) => tokens[i].includes('.') ? v.decimal() : v.toString()) };
}
export function parseSequenceInput(raw: string): ParseInputResult {
  try {
    const { values, rawTokens } = read(raw.trim().split(/[\s,，、;；]+/).filter(Boolean));
    return { ok: true, rawTokens, numbers: values.map(v => v.toNumber()) };
  } catch (e) { return { ok: false, numbers: [], rawTokens: [], error: (e as Error).message }; }
}
export function buildAiFallbackPrompt(tokens: string[], existingResults: PatternResult[]): string {
  const directions = existingResults.map(r => r.title + (r.nextTerms.length ? '（下一项 ' + r.nextTerms[0] + '）' : '（已达展示边界）')).join('、');
  return '请分析数列 ' + tokens.join(', ') + ' 的自然规律，给出预测、推导和验证次数。避免满阶插值，样本不足时请说明。'
    + (directions ? '本地已找到 ' + directions + '，请探索其他解释。' : '本地未找到简洁规律，可尝试数论、数位或生活线索。');
}
function recognize(input: Array<string | number>, options?: AnalysisOptions) {
  if (!Array.isArray(input)) throw new Error('请输入数字数组。');
  const { values: a, rawTokens } = read(Array.from(input, inputToken));
  const requested = options?.predictCount ?? 5;
  const count = Number.isNaN(requested) ? 5 : Math.min(30, Math.max(1, Math.floor(requested)));
  const horizon = Math.max(16, count);
  const models = notable(a, horizon, options?.includeFunPatterns ?? true);
  if (a.every(x => x.isInteger())) {
    models.push(...integerRecurrences(a, horizon), ...integerFeatures(a, horizon), ...consecutivePrimeSteps(a, horizon));
  }
  if (compatibleDenominators(a)) models.push(...polynomial(a, horizon), ...exponential(a, horizon), ...simplePowers(a, horizon),
    ...recurrence(a, horizon), ...alternating(a, horizon), ...split(a, horizon), ...adjacent(a, horizon), ...offset(a, horizon));
  const decimal = rawTokens.some(t => t.includes('.'));
  return { rawTokens, models, results: rank(models, a.length, count, decimal), decimal };
}

export function analyzeSequence(input: Array<string | number>, options?: AnalysisOptions): AnalysisSummary {
  let inputTokens: string[] = [], results: PatternResult[] = [], noPatternMessage: string | undefined;
  try {
    ({ rawTokens: inputTokens, results } = recognize(input, options));
    if (!results.length) noPatternMessage = '严格实锤标准下暂未找到简洁规律。可能样本偏短或接近随机，可再输入 1～2 个数，或尝试下方 AI 奇思妙想。';
  } catch (error) {
    noPatternMessage = (error as Error).message;
  }
  return {
    inputTokens, inputLength: inputTokens.length, results, noPatternMessage, verifiedCount: results.length,
    plausibleCount: 0, aiFallbackPrompt: buildAiFallbackPrompt(inputTokens, results)
  };
}

// Once six terms are known, every supported algebraic family advances by
// addition/subtraction and small rational multipliers (denominator <= 32).
// Differences, integer shifts and interleaving introduce no new prime factors.
// For an affine rule the additive constant is obtained from an earlier pair
// with the same multiplier. Each later term must therefore lie on the grid
// formed by the preceding denominators and one allowed multiplier.
const multiplierDenominators = Array.from({ length: 32 }, (_, i) => BigInt(i + 1))
  .reduce((multiple, n) => multiple * new Rational(n, multiple).num, 1n);
function compatibleDenominators(a: Rational[]) {
  if (a.length < 7 || a.every(x => x.isInteger())) return true;
  let denominator = 1n;
  for (let i = 0; i < a.length; i++) {
    const factor = new Rational(a[i].den, denominator).num;
    if (i >= 6 && multiplierDenominators % factor !== 0n) return false;
    denominator *= factor;
  }
  return true;
}

export function evaluatePatternTerm(
  input: Array<string | number>, patternId: string, n: number, options?: AnalysisOptions
): TermEvaluationResult {
  const fail = (error: string) => ({ ok: false, n, error });
  if (!Number.isInteger(n) || n < 1) return fail('项数 n 必须是正整数（≥ 1）');
  if (n > 1000) return fail('单次计算最高支持第 1000 项');
  try {
    const { rawTokens, models, results, decimal } = recognize(input, options);
    if (!results.some(r => r.id === patternId)) return fail('未找到对应的实锤规律，请重新分析数列');
    if (n <= rawTokens.length) return { ok: true, n, value: rawTokens[n - 1], note: '该项为输入数列中的已知项' };
    const model = models.find(m => m.id === patternId)!;
    let index = rawTokens.length;
    for (const term of model.future()) {
      checked(term);
      if (++index === n) {
        return { ok: true, n, value: formatTerm(term, decimal) };
      }
    }
    return fail('该规律当前仅收录到第 ' + index + ' 项，暂不支持更靠后的项数');
  } catch (error) {
    return fail(error instanceof DisplayLimit ? '第 ' + n + ' 项数值超过 500 位安全展示上限，已中止计算' : (error as Error).message);
  }
}

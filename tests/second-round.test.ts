import { it, expect } from 'vitest';
import { analyzeSequence, evaluatePatternTerm } from '../src/engine';

it.each([[1, 5, 9, 17], [1, 3, 11, 23]])('样本不足时拒绝短递推与交替 %j', (...input) => {
  expect(analyzeSequence(input)).toMatchObject({ results: [], plausibleCount: 0, verifiedCount: 0 });
});
it('30 项预测、差分表与独立的远距离求值使用同一起点', () => {
  const input = ['.1', '.2', '.3'];
  const rule = analyzeSequence(input, { predictCount: 40 }).results[0];
  expect(rule.nextTerms).toHaveLength(30);
  expect(rule.derivationTable?.rows[0].predictedValues).toEqual(rule.nextTerms);
  expect(evaluatePatternTerm(input, rule.id, 33)).toMatchObject({ ok: true, value: '3.3' });
  expect(evaluatePatternTerm(input, rule.id, 1000)).toMatchObject({ ok: true, value: '100' });
});
it('切片的有限规则报告相对于输入起点的最后项', () => {
  const input = [1, 3, 7, 8];
  const id = analyzeSequence(input).results.find(r => r.title.includes('第一声'))!.id;
  expect(evaluatePatternTerm(input, id, 5)).toMatchObject({ ok: true, value: '1000' });
  expect(evaluatePatternTerm(input, id, 6)).toMatchObject({ ok: false, error: expect.stringContaining('第 5 项') });
  expect(evaluatePatternTerm(input, id, 1, { includeFunPatterns: false }).ok).toBe(false);
});
it.each([
  [[1, 11, 21, 1211], 'look', 50],
  [[1, 2, 12, 212], 'concat', 1000],
  [[1, '1/10', '1/100'], 'exp', 501],
] as [Array<string | number>, string, number][])('爆炸或分母超限时及时中止 %j', (input, id, n) => {
  const start = performance.now();
  expect(evaluatePatternTerm(input, id, n)).toMatchObject({ ok: false, error: expect.stringContaining('500 位') });
  expect(performance.now() - start).toBeLessThan(50);
});
it.each([[[2, 4, 8], 2n ** 1000n], [[1, 3, 7, 15], 2n ** 1000n - 1n]] as [number[], bigint][])(
  '302 位的第 1000 项必须精确返回 %j', (input, value) => {
    const start = performance.now();
    expect(evaluatePatternTerm(input, 'exp', 1000)).toEqual({ ok: true, n: 1000, value: String(value) });
    expect(performance.now() - start).toBeLessThan(50);
  });
it('500 位和 501 位的精确分界同时适用于两个符号', () => {
  for (const sign of [1, -1]) {
    const input = [1, 10, 100].map(v => sign * v);
    expect(evaluatePatternTerm(input, 'exp', 500).value).toBe(String(BigInt(sign) * 10n ** 499n));
    expect(evaluatePatternTerm(input, 'exp', 501).error).toContain('500 位');
  }
});
it('阶乘超过索引表后继续计算，直到真正超限', () => {
  const a = [6, 24, 120], id = analyzeSequence(a).results.find(r => r.title === '阶乘数列')!.id;
  let value = 1n;
  for (let i = 1n; i <= 150n; i++) value *= i;
  expect(evaluatePatternTerm(a, id, 148).value).toBe(String(value));
  expect(evaluatePatternTerm(a, id, 1000).error).toContain('500 位');
});
it('已知项规范化、错误 ID、非法输入和 n 的上下界', () => {
  const a = ['+2.00', '4', '6'];
  expect(evaluatePatternTerm(a, 'poly-1', 1)).toEqual({ ok: true, n: 1, value: '2', note: '该项为输入数列中的已知项' });
  expect(evaluatePatternTerm(a, 'invalid', 1).ok).toBe(false);
  expect(evaluatePatternTerm(['a', 2, 3], 'poly-1', 1).ok).toBe(false);
  for (const n of [-1, 0, 0.5, NaN, Infinity]) expect(evaluatePatternTerm(a, 'poly-1', n).error).toBe('项数 n 必须是正整数（≥ 1）');
  expect(evaluatePatternTerm(a, 'poly-1', 1001).error).toBe('单次计算最高支持第 1000 项');
});
it('预览夹紧、默认值和 NaN', () => {
  for (const [request, count] of [[-1, 1], [1.9, 1], [20, 20], [30, 30], [100, 30], [NaN, 5], [undefined, 5]] as const) {
    expect(analyzeSequence([2, 4, 6], { predictCount: request }).results[0].nextTerms).toHaveLength(count);
  }
});
it.each([
  [1, 10, 3, 20, 5, 40, 7], [1, 3, 11, 23, 71], [3, 2, 8, 12, 28, 52, 108],
  [1, 3, 7, 9, 13, 15], [1, 5, 9, 17, 29], [31, 29, 31, 30], [1, 2, 8, 10, 27],
])('长预测的每条实锤均按其 ID 定位到第 30 个预测值 %j', (...input) => {
  const summary = analyzeSequence(input, { predictCount: 30 });
  expect(summary.plausibleCount).toBe(0);
  expect(summary.results.length).toBeGreaterThan(0);
  for (const rule of summary.results) {
    expect(rule.confidence).toBe('verified');
    expect(rule.nextTerms).toHaveLength(30);
    expect(evaluatePatternTerm(input, rule.id, input.length + 30).value).toBe(rule.nextTerms[29]);
  }
});
it('长分数等比按分子和分母的真实位数判断', () => {
  const start = performance.now();
  const result = evaluatePatternTerm([1, '2/3', '4/9'], 'exp', 1000);
  expect(result.value).toBe((2n ** 999n) + '/' + (3n ** 999n));
  expect(performance.now() - start).toBeLessThan(50);
});
it('常数子段的定义域相对于输入首项，已用完的彩蛋仍可查已知项', () => {
  const digits = '3141592653589793238462643383279502884197169399375105820974944592307816406286';
  const a = [...digits.slice(-5,-1)];
  const id = 'π-' + (digits.length-5);
  expect(evaluatePatternTerm(a,id,5).value).toBe(digits.at(-1));
  expect(evaluatePatternTerm(a,id,6).error).toContain('仅收录到第 5 项');
  expect(evaluatePatternTerm([1,3,7,8,1000],'tone-0',5).note).toContain('已知项');
});
it('长预览在拼接超过 500 位前停下，最后一个安全值仍可求取', () => {
  const a=[1,2,12,212];
  const rule=analyzeSequence(a,{predictCount:30}).results.find(r=>r.id==='concat')!;
  const last=a.length+rule.nextTerms.length;
  expect(rule.nextTermsNote).toContain('500 位');
  expect(rule.nextTerms.at(-1)!.length).toBeLessThanOrEqual(500);
  expect(evaluatePatternTerm(a,rule.id,last).value).toBe(rule.nextTerms.at(-1));
  expect(evaluatePatternTerm(a,rule.id,last+1).error).toContain('500 位');
});

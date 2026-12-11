import { it, expect } from 'vitest';
import { analyzeSequence, parseSequenceInput, buildAiFallbackPrompt } from '../src/engine';
import { Rational as R } from '../src/engine/rational';
const Q = R.fromString;
it('有理数约分、符号、四则、比较和负整数幂', () => {
  const a = Q('2/-3'), b = Q('.25');
  expect([a.add(b), a.sub(b), a.mul(b), a.div(b), a.powInt(-3)].map(String))
    .toEqual(['-5/12', '-11/12', '-1/6', '-8/3', '-27/8']);
  expect(a.compare(b)).toBe(-1);
  expect(a.abs().toLatex()).toBe('\\frac{2}{3}');
  expect(Q('-0.000').den).toBe(1n);
  expect(() => a.div(Q('0'))).toThrow();
});
it('支持全部分隔符及有符号分母', () => {
  expect(parseSequenceInput('+5，.5、6/8；0\t-0.2\n1/-3;2,3').rawTokens)
    .toEqual(['5', '0.5', '3/4', '0', '-0.2', '-1/3', '2', '3']);
});
it.each(['1,2', '', '1/0 1 2', '1.5/2 1 2', 'NaN 2 3', '2 3 Infinity', '1e2 2 3', Array(51).fill(0).join(',')])('拒绝无效输入 %s', s => {
  expect(parseSequenceInput(s).ok).toBe(false);
  expect(analyzeSequence(s.split(/[, ]/)).noPatternMessage).toBeTruthy();
});
it.each([
  [[2, -1, '1/2', '-1/4'], '1/8'],
  [[7, 0, 0, 0], '0'],
  [[0, 2, 2, 4, 6, 10], '16'],
] as [Array<number | string>, string][])('零、负数与分数的递推 %s', (a, next) => {
  expect(analyzeSequence(a).results.some(r => r.nextTerms[0] === next)).toBe(true);
});
it('非齐次递推可还原 p、q、c', () => {
  const a = [2, -1];
  while (a.length < 10) a.push(2 * a.at(-1)! - 3 * a.at(-2)! + 4);
  expect(analyzeSequence(a).results.find(r => r.category === 'recurrence')).toMatchObject({
    confidence: 'verified', nextTerms: expect.arrayContaining([String(2 * a.at(-1)! - 3 * a.at(-2)! + 4)])
  });
});
it('四阶差分全表', () => {
  const a = [1, 2, 3, 4, 5, 6, 7].map(n => n ** 4 - 2 * n + 5);
  expect(analyzeSequence(a).results.find(r => r.category === 'polynomial')?.derivationTable?.rows).toHaveLength(5);
});
it.each([
  [[3, 5, 15, 14, 16, 48, 47, 49, 147], '146'],
  [[1, 10, 3, 20, 5, 40, 7], '80'],
  [[2, 5, 4, 7, 6, 9], '8'],
  [[12, 21, 23, 32, 34], '43'],
  [[1, 11, 21, 1211], '111221'],
  [[12, 21, 30], '102'],
  [[11, 13, 17, 19], '23'],
  [[1, 1, 2, 5, 14], '42'],
  [[6, 24, 120], '720'],
  [[31, 29, 31, 30], '31']
] as [number[], string][])('运算、变换和独立插件 %s', (a, next) => {
  expect(analyzeSequence(a).results.some(r => r.nextTerms[0] === next)).toBe(true);
});
it('单层分拆不从两个观测点拟合各支', () => {
  expect(analyzeSequence([11, 32, 15, 37]).results.some(r => r.id.startsWith('split'))).toBe(false);
});
it('数字参数用科学计数法显示时仍按精确小数分析', () => {
  expect(analyzeSequence([1e-8, 2e-8, 3e-8]).results[0].nextTerms[0]).toBe('0.00000004');
});
it('长分数等比数列的增长分母仍可通过筛查', () => {
  const a = Array.from({ length: 30 }, (_, i) => '1/' + (31n ** BigInt(i)));
  expect(analyzeSequence(a).results.some(r => r.nextTerms[0] === '1/' + (31n ** 30n))).toBe(true);
});
it('受限幂次模板能预测超过差分上限的幂', () => {
  expect(analyzeSequence([4, 35, 246, 1027]).results.find(r => r.id === 'power-5')).toMatchObject({
    mathExpressionLatex: 'a_n = n^{5} + 3', nextTerms: ['3128', '7779', '16810', '32771', '59052']
  });
});
it('相邻和成等比，合并等价解后仍可核对推演表', () => {
  const a = [3, 2, 8, 12, 28, 52, 108];
  const r = analyzeSequence(a).results;
  expect(r.find(m => m.nextTerms[0] === '212')?.derivationTable?.rows).toContainEqual({
    label: '相邻和', values: ['5', '10', '20', '40', '80', '160'], predictedValues: ['320', '640', '1280', '2560', '5120']
  });
});
it('排序、数量限制和提示词使用相同结果', () => {
  const r = analyzeSequence([1, 3, 7, 9]);
  expect(r.results.length).toBeLessThanOrEqual(8);
  expect(r.results).toEqual(r.results.slice().sort((a, b) => a.complexityScore - b.complexityScore));
  expect(r.aiFallbackPrompt).toBe(buildAiFallbackPrompt(r.inputTokens, r.results));
});
it('确定性无规律长序列逐次计时', () => {
  let seed = 42;
  const samples = [];
  for (const length of [20, 30, 50, 50, 50, 30, 20, 50]) {
    const a = Array.from({ length }, () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed % 200003 - 100001; });
    const start = performance.now();
    const r = analyzeSequence(a);
    samples.push(performance.now() - start);
    expect(r.results).toHaveLength(0);
  }
  console.info('无规律整数序列单次最慢 ' + Math.max(...samples).toFixed(2) + ' ms');
  expect(Math.max(...samples)).toBeLessThan(100);
});

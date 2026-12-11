import { expect, it } from 'vitest';
import { analyzeSequence, parseSequenceInput } from '../src/engine';

it('分子分母均超出 Number 范围，但商接近 1', () => {
  const base = 10n ** 400n;
  const token = (base + 1n) + '/' + (base - 1n);
  const result = parseSequenceInput(token + ', 2, 3');
  expect(result.rawTokens[0]).toBe(token);
  expect(result.numbers[0]).toBe(1);
});
it('预测长度为 NaN 时仍返回默认的五项', () => {
  expect(analyzeSequence([2, 4, 6], { predictCount: NaN }).results[0].nextTerms).toEqual(['8', '10', '12', '14', '16']);
});
it('等价递推合并后仍保留指数通项与递推解释', () => {
  const equivalent = analyzeSequence([1, 3, 7, 15]).results.filter(r => r.nextTerms.slice(0, 3).join(',') === '31,63,127');
  expect(equivalent).toHaveLength(1);
  expect(equivalent[0].mathExpressionLatex).toBe('a_n = 2^{n} - 1');
  expect(equivalent[0].steps.join(' ')).toContain('a_{n-1}');
});
it('50 个互异长分数也须在 100ms 内排除伪规律', () => {
  let seed = 72031n;
  const modulus = 10n ** 110n - 33n;
  const draw = () => { seed = (seed * 937179823974197234761238497123354323n + 5917n) % modulus; return seed + 1n; };
  const input = Array.from({ length: 50 }, () => draw() + '/' + draw());
  const start = performance.now();
  const result = analyzeSequence(input);
  const elapsed = performance.now() - start;
  console.info('50 个长分数的单次分析 ' + elapsed.toFixed(2) + ' ms');
  expect(result.results).toHaveLength(0);
  expect(elapsed).toBeLessThan(100);
});
it('前几项有共同分母、后半段才出现无规律长分数', () => {
  let seed = 145n;
  const draw = () => { seed = (seed * 277219831234917239472837462873n + 41n) % (10n ** 110n - 17n); return seed + 1n; };
  const input = Array.from({ length: 50 }, (_, i) => draw() + '/' + (i < 12 ? 7n : draw()));
  const start = performance.now();
  expect(analyzeSequence(input).results).toHaveLength(0);
  expect(performance.now() - start).toBeLessThan(100);
});
it('两个常数的短数字片段相同，但随后走向不同', () => {
  const hits = analyzeSequence([1, 4, 1], { predictCount: 1 }).results;
  expect(hits.find(r => r.id.startsWith('π-'))?.nextTerms).toEqual(['5']);
  expect(hits.find(r => r.id.startsWith('√2-'))?.nextTerms).toEqual(['4']);
});

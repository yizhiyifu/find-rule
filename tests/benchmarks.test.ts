import { describe, it, expect } from 'vitest';
import { analyzeSequence, evaluatePatternTerm } from '../src/engine';
const results = (s: string) => analyzeSequence(s.split(','), { predictCount: 3 }).results;
describe('规格第 5 节', () => {
  it('二级等差及差分表', () => {
    expect(results('1,3,7,13')).toContainEqual(expect.objectContaining({
      confidence: 'verified',
      mathExpressionLatex: 'a_n = n^{2} - n + 1', nextTerms: ['21', '31', '43'], derivationTable: expect.objectContaining({
        rows: expect.arrayContaining([{ label: '2 阶差', values: ['2', '2'], predictedValues: ['2', '2', '2'] }])
      })
    }));
  });
  it('指数平移', () => expect(results('1,3,7,15')).toContainEqual(expect.objectContaining({
    confidence: 'verified', mathExpressionLatex: 'a_n = 2^{n} - 1', nextTerms: ['31', '63', '127']
  })));
  it('互质命中，短交替过滤', () => {
    expect(results('1,3,7,9').map(r => r.nextTerms[0])).toEqual(['11']);
    expect(results('1,3,7,9,13,15').some(r => r.confidence === 'verified' && r.nextTerms[0] === '19')).toBe(true);
  });
  it('图底', () => expect(results('1,3,7,12').find(r => r.id.startsWith('figure'))?.nextTerms[0]).toBe('18'));
  it('第一声', () => {
    const r = results('1,3,7,8');
    expect(r.find(x => x.category === 'fun')).toMatchObject({ nextTerms: ['1000'], mathExpressionLatex: null });
    expect(r.some(x => x.category !== 'fun' && x.confidence === 'verified')).toBe(false);
    expect(analyzeSequence([1, 3, 7, 8], { includeFunPatterns: false }).results.every(x => x.category !== 'fun')).toBe(true);
  });
  it.each([10, 11, 14])('前缀 1,3,7 接 %i 为空', x => expect(results('1,3,7,' + x)).toEqual([]));
  it.each([['1,5,9,17,29', '49'], ['1,3,11,23,71', '143'], ['1,2,8,10,27', '30']])('补足样本 %s', (s, next) => {
    expect(results(s).some(r => r.confidence === 'verified' && r.nextTerms[0] === next)).toBe(true);
  });
  it.each([
    ['1,3,7,13', 'poly-2', 10, '91'], ['1,3,7,15', 'exp', 10, '1023'],
    ['1,3,7,15', 'exp', 50, '1125899906842623'], ['1,1,2,3,5,8', 'fib-1', 20, '6765'],
    ['2,4,6', 'poly-1', 100, '200'], ['0.1,0.2,0.3', 'poly-1', 10, '1'], ['1/2,1,3/2,2', 'poly-1', 10, '5']
  ] as [string, string, number, string][])('精确求值 %s %s 第 %i 项', (s, id, n, value) => {
    expect(evaluatePatternTerm(s.split(','), id, n)).toEqual({ ok: true, n, value });
  });
  it.each(['1,199,-23,77', '1,99999,33,-586'])('拒绝乱数 %s', s => {
    const r = analyzeSequence(s.split(',')); expect(r.results).toEqual([]); expect(r.noPatternMessage).toBeTruthy();
  });
  it.each([['2,4,6', '8'], ['0,0,0,0', '0'], ['0.1,0.2,0.3', '0.4'], ['1/2,1,3/2,2', '5/2']])('精确等差 %s', (s, next) => {
    expect(results(s).find(x => x.confidence === 'verified' && x.category === 'polynomial')?.nextTerms[0]).toBe(next);
  });
});

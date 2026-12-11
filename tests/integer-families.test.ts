import { expect, it } from 'vitest';
import { analyzeSequence, evaluatePatternTerm } from '../src/engine';

// Fixed before the baseline scan. The last value is withheld from recognition.
const cases: [string, string, number[], number][] = [
  ["序号乘法", "index-first", [1, 2, 5, 16, 65], 326],
  ["序号变体", "index-first", [2, 7, 36, 253, 2278, 25059], 325768],
  ["错排", "index-pair", [0, 1, 2, 9, 44, 265], 1854],
  ["乘积加一", "product-rec", [1, 2, 3, 7, 22], 155],
  ["平方加一", "square-rec", [1, 2, 5, 26, 677], 458330],
  ["西尔维斯特", "square-rec", [2, 3, 7, 43, 1807], 3263443],
  ["自幂", "self-power", [1, 4, 27, 256], 3125],
  ["自幂平移", "self-power", [2, 5, 28, 257], 3126],
  ["多乘一次序号", "self-power", [1, 8, 81, 1024], 15625],
  ["质数平移", "shift-primes", [3, 4, 6, 8, 12], 14],
  ["阶乘平移", "shift-factorial", [0, 1, 5, 23, 119], 719],
  ["斐波那契平移", "shift-fib", [3, 3, 4, 5, 7, 10], 15],
  ["Recamán", "recaman", [0, 1, 3, 6, 2, 7, 13, 20], 12],
  ["因数个数", "divisors", [1, 2, 2, 3, 2, 4, 2, 4], 3],
  ["二进制位计数", "popcount", [0, 1, 1, 2, 1, 2, 2, 3], 1],
  ["快乐数链", "happy", [19, 82, 68, 100, 1], 1],
  ["跨位数回文", "palindrome", [77, 88, 99, 101, 111], 121],
  ["连续质数作差", "prime-gaps-sum", [4, 6, 9, 14, 21, 32], 45],
  ["格雷码", "gray", [0, 1, 3, 2, 6, 7, 5, 4], 12],
];
it.each(cases)('%s 能识别且精确预测留出项', (_name, id, input, expected) => {
  const summary = analyzeSequence(input);
  const rule = summary.results.find(r => r.id.startsWith(id));
  expect(rule?.confidence).toBe('verified');
  expect(rule?.nextTerms[0]).toBe(String(expected));
  expect(evaluatePatternTerm(input, rule!.id, input.length + 1).value).toBe(String(expected));
});
it('倍增数列默认展示等比，并保留两个数位解释', () => {
  const hits = analyzeSequence([1, 2, 4, 8, 16]).results;
  expect(hits[0].id).toBe('exp');
  expect(hits.map(r => r.id).sort()).toEqual(['digit-step-和', 'digit-step-积', 'exp'].sort());
});

function evaluate(input: number[], prefix: string, n: number) {
  const hit = analyzeSequence(input).results.find(r => r.id.startsWith(prefix));
  expect(hit, prefix).toBeDefined();
  return evaluatePatternTerm(input, hit!.id, n);
}

it.each(cases)('%s 拒绝末项被篡改的同一解释', (_name, prefix, input) => {
  const corrupted = [...input.slice(0, -1), input.at(-1)! + 73];
  expect(analyzeSequence(corrupted).results.some(r => r.id.startsWith(prefix))).toBe(false);
});

it.each([
  ['index-first', [1, 2, 5, 16, 65]], ['index-pair', [0, 1, 2, 9, 44, 265]],
  ['square-rec', [2, 3, 7, 43, 1807]], ['product-rec', [1, 2, 3, 7, 22]],
  ['self-power', [2, 5, 28, 257]], ['shift-factorial', [0, 1, 5, 23, 119]]
] as [string, number[]][])('%s 中止超过 500 位的远距求值', (prefix, input) => {
  const id = analyzeSequence(input).results.find(r => r.id.startsWith(prefix))!.id;
  const start = performance.now();
  expect(evaluatePatternTerm(input, id, 1000).error).toContain('500 位');
  expect(performance.now() - start).toBeLessThan(50);
});
it.each([
  ['divisors', [1, 2, 2, 3, 2, 4, 2, 4], 16], ['popcount', [0, 1, 1, 2, 1, 2, 2, 3], 8],
  ['gray', [0, 1, 3, 2, 6, 7, 5, 4], 999 ^ (999 >> 1)], ['happy', [19, 82, 68, 100, 1], 1],
  ['palindrome', [77, 88, 99, 101, 111], 91619], ['shift-primes', [3, 4, 6, 8, 12], 7920]
] as [string, number[], number][])('%s 精确续写到第 1000 项', (id, input, expected) => {
  expect(evaluate(input, id, 1000)).toEqual({ ok: true, n: 1000, value: String(expected) });
});
it('Recamán 在远距离也保留完整访问历史', () => {
  const terms = [0];
  for (let k = 1; k < 1000; k++) {
    const prev = terms[k - 1], backward = prev - k;
    terms.push(backward > 0 && !terms.includes(backward) ? backward : prev + k);
  }
  expect(evaluate(terms.slice(0, 8), 'recaman', 1000).value).toBe(String(terms[999]));
});
it('跨过质数索引表后，每一步仍取连续质数', () => {
  const sieve = Array<boolean>(20000).fill(true);
  for (let p = 2; p * p < sieve.length; p++) if (sieve[p]) {
    for (let j = p * p; j < sieve.length; j += p) sieve[j] = false;
  }
  const primes = sieve.flatMap((yes, i) => yes && i >= 2 ? [i] : []);
  const first = primes.indexOf(1493);
  const shifted = primes.slice(first, first + 6).map(p => p - 2);
  expect(evaluate(shifted, 'shift-primes', 100).value).toBe(String(primes[first + 99] - 2));
  const sums = [4];
  for (const p of primes.slice(first, first + 6)) sums.push(sums.at(-1)! + p);
  expect(primes.length - first).toBeGreaterThanOrEqual(999);
  const expected = primes.slice(first, first + 999).reduce((sum, p) => sum + p, 4);
  expect(evaluate(sums, 'prime-gaps-sum', 1000).value).toBe(String(expected));
});
it('负平移的斐波那契不会把首项错当成 F₀', () => {
  const input = [-1, -1, 0, 1, 3, 6];
  let prev = 0n, curr = 1n;
  for (let n = 1; n < 1000; n++) [prev, curr] = [curr, prev + curr];
  expect(evaluate(input, 'shift-fib', 1000).value).toBe(String(curr - 2n));
});
it('变系数和非线性模型也适用于其他种子、符号和常数', () => {
  const examples = [
    { id: 'index-first', terms: [-2], step: (h: number[]) => (2 * (h.length + 1) - 3) * h.at(-1)! - 1 },
    { id: 'index-pair', terms: [2, -1], step: (h: number[]) => (h.length + 2) * (h.at(-1)! + h.at(-2)!) },
    { id: 'square-rec', terms: [3], step: (h: number[]) => h.at(-1)! ** 2 - 2 * h.at(-1)! + 2 },
    { id: 'product-rec', terms: [2, 4], step: (h: number[]) => h.at(-1)! * h.at(-2)! - 3 }
  ];
  for (const { id, terms, step } of examples) {
    while (terms.length < (id === 'square-rec' ? 5 : 6)) terms.push(step(terms));
    expect(evaluate(terms, id, terms.length + 1).value).toBe(String(step(terms)));
  }
});
it('数位玩法保留自然语言，等差优先于回文巧合', () => {
  const hits = analyzeSequence([22, 33, 44, 55, 66]).results;
  expect(hits[0].id).toBe('poly-1');
  for (const [_name, id, input] of cases.filter(c => ['happy', 'gray', 'popcount', 'palindrome', 'shift-primes', 'prime-gaps-sum'].includes(c[1]))) {
    expect(analyzeSequence(input).results.find(r => r.id.startsWith(id))?.mathExpressionLatex).toBeNull();
  }
});
it.each([[[1, 2, 5, 16], 'index-first'], [[1, 2, 3, 7], 'product-rec'], [[2, 3, 7, 43], 'square-rec'],
[[0, 1, 2, 9, 44], 'index-pair'], [[3, 4, 6, 8], 'shift-primes'], [[0, 1, 3, 2], 'gray']] as [number[], string][])('样本过短时拒绝该家族 %j', (input, id) => {
  expect(analyzeSequence(input).results.some(r => r.id.startsWith(id))).toBe(false);
});
it('固定种子、四种取值分布的无规律长整数序列均为空且逐次低于 100 ms', () => {
  let seed = 62711;
  const random = () => seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  let worst = 0;
  for (let sample = 0; sample < 120; sample++) {
    let last = 0;
    const input = Array.from({ length: [20, 30, 50][sample % 3] }, () => {
      const r = random();
      switch (sample % 4) {
        case 0: return r % 17 - 8;
        case 1: return last += 1 + (r % 9);
        case 2: return (r % 1000003) - 500001;
        default: return r % 127;
      }
    });
    const start = performance.now();
    const summary = analyzeSequence(input);
    worst = Math.max(worst, performance.now() - start);
    expect(summary.results).toEqual([]);
    expect(summary.plausibleCount).toBe(0);
  }
  console.info('第三轮 120 组无规律长整数最慢 ' + worst.toFixed(2) + ' ms');
  expect(worst).toBeLessThan(100);
});
it('略去初始零的 Recamán 序列仍沿用原步数', () => {
  expect(evaluate([1, 3, 6, 2, 7, 13, 20], 'recaman', 8).value).toBe('12');
});
it('连续回文从 500 位跨到 501 位时安全停止', () => {
  const half = 10n ** 250n - 1n;
  const input = Array.from({ length: 5 }, (_, i) => {
    const left = String(half - 4n + BigInt(i));
    return left + [...left].reverse().join('');
  });
  const hits = analyzeSequence(input).results;
  const rule = hits.find(r => r.id === 'palindrome')!;
  expect(rule.nextTerms).toHaveLength(0);
  expect(evaluatePatternTerm(input, rule.id, 5).value).toBe('9'.repeat(500));
  expect(evaluatePatternTerm(input, rule.id, 6).error).toContain('500 位');
});

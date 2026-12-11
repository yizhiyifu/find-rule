import { forecast, type Model } from '../model';
import { Rational as R } from '../rational';

function* recaman() {
  const used = new Set<bigint>([0n]);
  let value = 0n;
  yield value;
  for (let k = 1n; ; k++) {
    const backward = value - k;
    value = backward > 0n && !used.has(backward) ? backward : value + k;
    used.add(value);
    yield value;
  }
}

function divisorCount(n: bigint) {
  let count = 0n;
  for (let d = 1n; d * d <= n; d++) {
    if (n % d === 0n) count += d * d === n ? 1n : 2n;
  }
  return count;
}

function popcount(n: bigint) {
  let ones = 0n;
  while (n) { n &= n - 1n; ones++; }
  return ones;
}

function* ordered(start: bigint, term: (n: bigint) => bigint) {
  for (let n = start; ; n++) yield term(n);
}

function* iterate(seed: bigint, successor: (n: bigint) => bigint) {
  for (let n = seed; ; n = successor(n)) yield n;
}

function squareDigitSum(n: bigint) {
  let sum = 0n;
  while (n) {
    const digit = n % 10n;
    sum += digit * digit;
    n /= 10n;
  }
  return sum;
}

// Increment the leading half and mirror it. A carry across the middle
// creates the shortest palindrome with one extra digit, e.g. 999 -> 1001.
function nextPalindrome(n: bigint) {
  const s = String(n);
  if (n < 9n) return n + 1n;
  const width = Math.ceil(s.length / 2);
  const half = String(BigInt(s.slice(0, width)) + 1n);
  if (half.length > width) return 10n ** BigInt(s.length) + 1n;
  const mirror = half.slice(0, Math.floor(s.length / 2));
  return BigInt(half + [...mirror].reverse().join(''));
}

export function integerFeatures(a: R[], count: number): Model[] {
  if (a.length < 5 || a.some(x => x.num < 0n)) return [];
  const out: Model[] = [];
  function match(id: string, title: string, description: string, source: () => Generator<bigint>) {
    const probe = source();
    for (const x of a) if (probe.next().value !== x.num) return;
    out.push({
      id, title, description, category: 'notable', latex: null, p: 1, v: a.length - 1, params: [], family: id,
      digitRule: id !== 'divisors' && id !== 'recaman',
      ...forecast(count, function*() {
        const terms = source();
        for (let i = 0; i < a.length; i++) terms.next();
        for (const value of terms) yield new R(value);
      })
    });
  }

  // Some presentations start at the first move and omit the initial zero.
  function* recamanFromInput() {
    const sequence = recaman();
    if (a[0].num === 1n) sequence.next();
    yield* sequence;
  }
  match('recaman', 'Recamán 数列', '从 0 出发，第 k 步尝试减 k；若结果为正且从未出现，就采用它，否则加 k。', recamanFromInput);
  if (a.length >= 6) {
    match('divisors', '正因数个数', '从 1 起依次统计每个正整数有多少个正因数。', () => ordered(1n, divisorCount));
    for (const start of [0n, 1n]) {
      match('popcount-' + start, '二进制 1 的个数', '从 ' + start + ' 起，逐个统计整数的二进制写法中有几个 1。',
        () => ordered(start, popcount));
      match('gray-' + start, '二进制反射格雷码', '从 ' + start + ' 起，把整数与自己右移一位的结果逐位异或，读出对应的十进制数。',
        () => ordered(start, n => n ^ (n >> 1n)));
    }
  }
  if (new Set(a.map(String)).size >= 3) {
    match('happy', '各位平方和迭代', '每次把各位数字分别平方后求和。到达 1 后，后续项都为 1。',
      () => iterate(a[0].num, squareDigitSum));
  }
  const first = String(a[0]);
  if (a.at(-1)!.num >= 10n && first === [...first].reverse().join('')) {
    match('palindrome', '连续回文整数', '从首项开始，按升序列出正读和反读相同的十进制整数。',
      () => iterate(a[0].num, nextPalindrome));
  }
  return out;
}

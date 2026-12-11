import { Rational as R } from '../rational';
import { DisplayLimit, forecast, type Model } from '../model';

interface Entry {
  id: string; title: string; description: string; terms: bigint[]; formula?: string;
  fun?: boolean; prefix?: boolean; periodic?: boolean; algebra?: boolean;
}
const catalog: Entry[] = [];
function add(id: string, title: string, description: string, terms: bigint[], extra: Partial<Entry> = {}) {
  catalog.push({ id, title, description, terms, ...extra });
}
const indices = Array.from({ length: 128 }, (_, i) => BigInt(i + 1));
const primes: bigint[] = [], composites: bigint[] = [];
for (let i = 2n; i < 1500n; i++) {
  const prime = !primes.some(p => p * p <= i && i % p === 0n);
  (prime ? primes : composites).push(i);
}
add('primes', '质数', '按从小到大顺序列出只有两个正因数的整数。', primes);
add('composites', '合数', '按升序列出有两个以上正因数的整数。', composites);
add('coprime', '与 10 互质的正整数', '依次跳过 2 或 5 的倍数。', indices.filter(n => n % 2n !== 0n && n % 5n !== 0n));
for (const [id, title, start] of [['fib', '斐波那契', [0n, 1n]], ['lucas', '卢卡斯', [2n, 1n]]] as const) {
  const terms: bigint[] = [...start];
  while (terms.length < 128) terms.push(terms.at(-1)! + terms.at(-2)!);
  add(id, title + '数列', '每一项是前两项之和。', terms, { formula: 'a_n=a_{n-1}+a_{n-2}', algebra: true });
}
let factorial = 1n, catalan = 1n;
add('factorial', '阶乘数列', '相邻倍率是逐次增一的正整数。', indices.map(n => factorial *= n), { formula: '(k+1)!' });
add('catalan', '卡特兰数', '从 1 开始，第 k 项乘以 (4k−2)/(k+1) 得到下一项。',
  [1n, ...indices.map(k => catalan = catalan * (4n * k - 2n) / (k + 1n))]);
for (const [id, title, term, formula] of [
  ['triangle', '三角形数', (k: bigint) => k * (k + 1n) / 2n, '\\frac{k(k+1)}{2}'],
  ['square', '平方数', (k: bigint) => k * k, 'k^2'], ['cube', '立方数', (k: bigint) => k ** 3n, 'k^3']
] as const) add(id, title, '依次取连续正整数的' + title + '。', indices.map(term), { formula, algebra: true });
const figure = [1n], used = new Set(figure);
let gap = 2n;
while (figure.length < 128) {
  while (used.has(gap)) gap++;
  const term = figure.at(-1)! + gap++;
  figure.push(term); used.add(term);
}
add('figure', '霍夫施塔特图-底数列', '从 1 开始，依次加上不属于本数列的正整数。', figure);
for (const [name, digits] of [
  ['π', '3141592653589793238462643383279502884197169399375105820974944592307816406286'],
  ['e', '2718281828459045235360287471352662497757247093699959574966967627724076630353'],
  ['√2', '1414213562373095048801688724209698078569671875376948073176679737990732478462']
]) add(name, name + ' 的数字位', '顺次读取常数 ' + name + ' 的十进制数字。', [...digits].map(BigInt));
add('tone', '普通话第一声数字', '依次读作 yī、sān、qī、bā、yī qiān。', [1n, 3n, 7n, 8n, 1000n], { fun: true, prefix: true });
for (const feb of [28, 29]) add('months-' + feb, (feb === 28 ? '平年' : '闰年') + '月份天数', '从当前月份起依次取各月天数，按同一年型循环。',
  [31, feb, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31].map(BigInt), { fun: true, periodic: true });
add('loops', '含封闭圆圈的数字', '按升序选取十进制写法中含 0、6、8 或 9 的非负整数。',
  [0n, ...indices].filter(x => /[0689]/.test(String(x))), { fun: true });
add('strokes', '中文数字的笔画数', '依次写一、二、三、四、五、六、七、八、九、十，数出各字的笔画。',
  [1, 2, 3, 5, 4, 4, 2, 2, 2, 2].map(BigInt), { fun: true, prefix: true });
function readRuns(s: string) { return s.replace(/(\d)\1*/g, run => String(run.length) + run[0]); }
function digitValue(s: string, product: boolean) {
  return [...s].reduce((a, c) => product ? a * BigInt(c) : a + BigInt(c), product ? 1n : 0n);
}


function prime(n: bigint) {
  for (let d = 2n; d * d <= n; d++) if (n % d === 0n) return false;
  return n >= 2n;
}

// The table is a recognition index. Only constants and curated finite lists
// actually end there. Continue mathematical sequences from their exact state.
function* catalogTerms(e: Entry, start: number): Generator<bigint> {
  let i = start;
  if (e.periodic) {
    while (true) yield e.terms[i++ % e.terms.length];
  }
  while (i < e.terms.length) yield e.terms[i++];
  let last = e.terms.at(-1)!, previous = e.terms.at(-2)!;
  const occupied = e.id === 'figure' ? new Set(e.terms) : undefined;
  let step = last - previous + 1n;
  while (true) {
    const k = BigInt(i++);
    switch (e.id) {
      case 'fib': case 'lucas': [previous, last] = [last, last + previous]; break;
      case 'factorial': last *= k + 1n; break;
      case 'catalan': last = last * (4n * k - 2n) / (k + 1n); break;
      case 'triangle': last = (k + 1n) * (k + 2n) / 2n; break;
      case 'square': last = (k + 1n) ** 2n; break;
      case 'cube': last = (k + 1n) ** 3n; break;
      case 'figure':
        while (occupied!.has(step)) step++;
        last += step++;
        occupied!.add(last);
        break;
      case 'coprime': do { last++; } while (last % 2n === 0n || last % 5n === 0n); break;
      case 'loops': do { last++; } while (!/[0689]/.test(String(last))); break;
      case 'primes': case 'composites':
        do { last++; } while (prime(last) !== (e.id === 'primes'));
        break;
      default: return;
    }
    yield last;
  }
}

function suffixPossible(prefix: bigint, remaining: number, target: bigint, product: boolean) {
  if (!product) return prefix <= target && target - prefix <= BigInt(9 * remaining);
  if (target === 0n) return prefix === 0n || remaining > 0;
  if (!prefix || target % prefix) return false;
  let quotient = target / prefix, needed = 0;
  for (let d = 9n; d >= 2n; d--) {
    while (quotient % d === 0n) { quotient /= d; needed++; }
  }
  return quotient === 1n && needed <= remaining;
}

// Find the lexicographic successor among equal-length digit strings. Skip
// entire suffixes using their achievable digit sum/product, including zero.
function nextDigits(n: bigint, target: bigint, product: boolean): bigint {
  const digits = [...String(n)].map(Number);
  const initial = product ? 1n : 0n;
  const combine = (p: bigint, d: number) => product ? p * BigInt(d) : p + BigInt(d);
  const prefixes = [initial];
  for (const digit of digits) prefixes.push(combine(prefixes.at(-1)!, digit));
  for (let length = digits.length; length <= 500; length++) {
    for (let pos = length === digits.length ? length - 1 : 0; pos >= 0; pos--) {
      let prefix = prefixes[pos];
      const start = length === digits.length ? digits[pos] + 1 : 1;
      for (let d = start; d <= 9; d++) {
        const value = combine(prefix, d);
        if (!suffixPossible(value, length - pos - 1, target, product)) continue;
        const result = [...digits.slice(0, pos), d];
        prefix = value;
        while (result.length < length) {
          let next = 0;
          while (!suffixPossible(combine(prefix, next), length - result.length - 1, target, product)) next++;
          prefix = combine(prefix, next);
          result.push(next);
        }
        return BigInt(result.join(''));
      }
    }
  }
  throw new DisplayLimit();
}

export function notable(a: R[], count: number, fun: boolean): Model[] {
  if (!a.every(x => x.isInteger() && x.num >= 0n)) return [];
  const nums = a.map(x => x.num), out: Model[] = [];
  function put(id: string, title: string, description: string, terms: () => IterableIterator<bigint>, extra: Partial<Model> = {}) {
    const prediction = forecast(count, function*() {
      for (const n of terms()) yield new R(n);
    });
    out.push({
      id, title, description, latex: null, category: 'notable', params: [], p: 1, v: a.length - 1,
      family: id, digitRule: true, ...extra, ...prediction,
      note: prediction.next.length < count ? (('note' in prediction && prediction.note) || '已列到本规则收录的最后一项。') : undefined
    });
  }
  for (const e of catalog) {
    if (e.fun && !fun || e.id === 'tone' && a.length < 4) continue;
    for (let i = 0; i < (e.prefix ? 1 : e.terms.length); i++) {
      if (!nums.every((x, j) => x === e.terms[e.periodic ? (i + j) % e.terms.length : i + j])) continue;
      let latex = e.formula ?? null;
      if (e.id === 'factorial') latex = 'a_n=' + (i ? '(n+' + i + ')!' : 'n!');
      else if (latex?.includes('k')) latex = 'a_n=' + latex.replaceAll('k', i ? '(n+' + i + ')' : 'n');
      put(e.id + '-' + i, e.title, e.description, () => catalogTerms(e, i + a.length), {
        latex, digitRule: e.id === 'loops', category: e.fun ? 'fun' : 'notable', family: e.algebra ? undefined : e.id
      });
    }
  }
  const s = nums.map(String);
  if (s.slice(1).every((term, i) => readRuns(s[i]) === term)) {
    put('look', '外观数列（读数数列）', '从左到右把连续的相同数字读成“个数、数字”。', function*() {
      let last = s.at(-1)!;
      while (true) {
        last = readRuns(last);
        if (last.length > 500) throw new DisplayLimit();
        yield BigInt(last);
      }
    });
  }
  for (const product of [false, true]) {
    const label = product ? '积' : '和', val = (n: bigint) => digitValue(String(n), product);
    if (nums.slice(1).every((x, i) => x === nums[i] + val(nums[i])) && nums.some(x => x !== nums[0])) {
      put('digit-step-' + label, '数位' + label + '递推', '每次把当前数字的各位之' + label + '加回当前项。', function*() {
        let last = nums.at(-1)!;
        while (true) yield last += val(last);
      });
    }
    const target = val(nums[0]);
    if (nums.every((x, i) => x < 10000n && (!i || x > nums[i - 1]) && val(x) === target)
      && nums.slice(1).every((x, i) => nextDigits(nums[i], target, product) === x)) {
      put('digits-' + label, '各位数字之' + label + '恒定', '按升序依次取各位数字之' + label + '等于 ' + target + ' 的整数。', function*() {
        let last = nums.at(-1)!;
        while (true) yield last = (!product && target === 1n) ? last * 10n :
          (product && target === 1n) ? last * 10n + 1n : nextDigits(last, target, product);
      });
    }
  }
  if (a.length >= 4 && s.every((v, i) => i < 2 || v === s[i - 2] + s[i - 1])) {
    put('concat', '相邻数字拼接', '将前两项依次写在一起作为下一项。', function*() {
      let [x, y] = s.slice(-2);
      while (true) {
        if (x.length + y.length > 500) throw new DisplayLimit();
        [x, y] = [y, x + y];
        yield BigInt(y);
      }
    });
  }
  if (a.length >= 5) {
    const delta = nums[2] - nums[1], reverse = (n: bigint) => BigInt([...String(n)].reverse().join(''));
    if (delta >= 0n && delta <= 9n && s[0].length >= 2 && nums.slice(1).every((x, i) => x === (i % 2 ? nums[i] + delta : reverse(nums[i])))) {
      put('reverse', '数字反转交替', '交替反转十进制数字、加上 ' + delta + '。', function*() {
        let last = nums.at(-1)!;
        for (let i = a.length; ; i++) yield last = i % 2 ? reverse(last) : last + delta;
      });
    }
  }
  return out;
}

// Match the known family's recognition table, then continue from its generator
// so a shifted subsequence retains its origin beyond the end of the table.
export function shiftedClassics(a: R[], count: number): Model[] {
  if (a.length < 5 || !a.every(x => x.isInteger())) return [];
  const out: Model[] = [];
  for (const entry of catalog) {
    if (!['primes', 'factorial', 'fib'].includes(entry.id)) continue;
    for (const offset of [-2n, -1n, 1n, 2n]) {
      const first = a[0].num - offset;
      for (let i = entry.terms.indexOf(first); i >= 0; i = entry.terms.indexOf(first, i + 1)) {
        const probe = catalogTerms(entry, i);
        if (!a.every(x => probe.next().value === x.num - offset)) continue;
        const suffix = offset < 0n ? String(offset) : '+' + offset;
        const latex = entry.id === 'primes' ? null : entry.id === 'factorial' ?
          'a_n=' + (i ? '(n+' + i + ')!' : 'n!') + suffix :
          'a_n=a_{n-1}+a_{n-2}' + (offset > 0n ? '-' + offset : '+' + (-offset));
        out.push({
          id: 'shift-' + entry.id + '-' + i + '-' + offset, title: entry.title + '整体平移 ' + suffix,
          category: 'transform', latex, description: '从' + entry.title + '的第 ' + (i + 1) + ' 项开始，每一项都加上 ' + offset + '。',
          p: 2, v: a.length - 2, params: [new R(offset)], family: entry.id === 'primes' ? 'shift-primes' : undefined,
          ...forecast(count, function*() {
            const terms = catalogTerms(entry, i);
            for (let j = 0; j < a.length; j++) terms.next();
            for (const term of terms) yield new R(term + offset);
          })
        });
      }
    }
  }
  return out;
}

export function consecutivePrimeSteps(a: R[], count: number): Model[] {
  if (a.length < 5) return [];
  const start = primes.indexOf(a[1].num - a[0].num);
  if (start < 0) return [];
  const entry = catalog.find(e => e.id === 'primes')!;
  const probe = catalogTerms(entry, start);
  if (!a.slice(1).every((x, i) => x.num - a[i].num === probe.next().value)) return [];
  return [{
    id: 'prime-gaps-sum', title: '依次加上连续质数', category: 'notable', latex: null,
    description: '从 ' + a[0] + ' 出发，依次加上从 ' + primes[start] + ' 开始的连续质数。', p: 2, v: a.length - 2,
    params: [], family: 'prime-gaps-sum', ...forecast(count, function*() {
      let last = a.at(-1)!.num;
      const terms = catalogTerms(entry, start);
      for (let i = 1; i < a.length; i++) terms.next();
      for (const p of terms) yield new R(last += p);
    })
  }];
}

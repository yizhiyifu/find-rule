import { ONE, Rational as R, int } from '../rational';
import { expression, extend, indexed, small, type Model } from '../model';

export function exponential(a: R[], count: number): Model[] {
  const first = a[1].sub(a[0]);
  if (first.isZero()) return [];
  const r = a[2].sub(a[1]).div(first);
  if (r.equals(ONE) || !small(r, 100, 32)) return [];
  const c = a[1].sub(r.mul(a[0]));
  if (!a.slice(3).every((x, i) => x.equals(a[i + 2].mul(r).add(c)))) return [];
  const shift = c.div(ONE.sub(r));
  const amplitude = a[0].sub(shift);
  const pure = shift.isZero();
  if (!pure && a.length < 4) return [];
  const unitAmplitude = amplitude.abs().equals(ONE) || amplitude.equals(r);
  if (!pure && !small(shift, 100, 16)) return [];
  const base = r.num < 0n || !r.isInteger() ? '(' + r.toLatex() + ')' : r.toLatex();
  const power = amplitude.equals(r) && !r.isZero() ? [ONE, base + '^{n}'] as [R, string] :
    [amplitude, (amplitude.abs().equals(ONE) ? '' : '\\cdot ') + base + '^{n-1}'] as [R, string];
  return [{
    id: 'exp', title: pure ? '等比数列' : '指数平移', category: 'exponential',
    latex: 'a_n = ' + expression([power, [shift, '']]), description: '每项减去 ' + shift + ' 后，依次乘以 ' + r + '。',
    params: [r, shift], p: pure || unitAmplitude ? 2 : 3, v: a.length - (pure ? 1 : 2),
    steps: ['等价递推：a_n = ' + expression([[r, 'a_{n-1}'], [c, '']])],
    ...extend(a, count, h => h[h.length - 1].mul(r).add(c))
  }];
}

// Restricted one-coefficient templates are identifiable earlier than a general
// degree-k polynomial. The exponent is chosen from a bounded integer family.
export function simplePowers(a: R[], count: number): Model[] {
  for (let k = 2; k <= 10; k++) {
    const power = (i: number) => int(i + 1).powInt(k);
    const shift = a[0].sub(ONE);
    for (const shifted of [true, false]) {
      const c = shifted ? shift : a[0];
      if (!small(c, 40, 12) || (!shifted && c.isZero())) continue;
      if (a.length === 3 && !c.equals(ONE) && !c.isZero()) continue;
      const term = (i: number) => shifted ? power(i).add(c) : power(i).mul(c);
      if (!a.every((x, i) => x.equals(term(i)))) continue;
      const symbol = 'n^{' + k + '}';
      const formula = shifted ? expression([[ONE, symbol], [c, '']]) : expression([[c, symbol]]);
      return [{
        id: 'power-' + k, title: '整数幂次规律', category: 'exponential', latex: 'a_n = ' + formula,
        description: '将项序号取 ' + k + ' 次幂，再' + (shifted ? '加上 ' : '乘以 ') + c + '。',
        params: [int(k), c], p: 2, v: a.length - 1,
        ...indexed(a.length, count, term)
      }];
    }
  }
  return [];
}

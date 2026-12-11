import { Rational as R, ZERO, int } from '../rational';
import { extend, expression, small, type Model } from '../model';

import { solve } from './linearSystem';

export function recurrence(a: R[], count: number): Model[] {
  if (a.length < 4) return [];
  function make(p: R, q: R, c: R): Model[] {
    if (q.isZero() || ![p, q, c].every(x => small(x, a.length === 4 ? 4 : 20, a.length === 4 ? 2 : 6))) return [];
    const latex = 'a_n = ' + expression([[p, 'a_{n-1}'], [q, 'a_{n-2}'], [c, '']]);
    return [{
      id: 'rec-' + [p, q, c].join('_'), title: '二阶线性递推', category: 'recurrence', latex,
      description: '前一项乘以 ' + p + '，加上前两项中较早一项的 ' + q + ' 倍，再加 ' + c + '。',
      params: [p, q, c], p: c.isZero() ? 2 : 3, v: a.length - 2,
      ...extend(a, count, h => h[h.length - 1].mul(p).add(h[h.length - 2].mul(q)).add(c))
    }];
  }
  const results: Model[] = [];
  const firstDifference = a[1].sub(a[0]);
  if (!firstDifference.isZero()) {
    const p = a[2].sub(a[1]).div(firstDifference);
    const c = a[1].sub(p.mul(a[0]));
    if (small(p, 32, 32) && small(c, 32, 16) && a.slice(1).every((x, i) => x.equals(a[i].mul(p).add(c)))) {
      results.push({
        id: 'affine', category: 'recurrence', title: '一阶仿射递推',
        latex: 'a_n = ' + expression([[p, 'a_{n-1}'], [c, '']]), description: '前一项乘以 ' + p + '，再加 ' + c + '。',
        params: [p, c], p: 2, v: a.length - 2, ...extend(a, count, h => h.at(-1)!.mul(p).add(c))
      });
    }
  }
  for (const width of [2, 3]) {
    if (a.length < width + 2) continue;
    const rows = a.slice(2).map((value, i) => width === 2 ? [a[i + 1], a[i], value] : [a[i + 1], a[i], int(1), value]);
    const coeff = solve(rows, width);
    if (coeff) results.push(...make(coeff[0], coeff[1], coeff[2] ?? ZERO));
  }
  return results;
}

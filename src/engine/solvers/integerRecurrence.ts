import { Rational as R, int, ONE } from '../rational';
import { expression, extend, indexed, small, type Model } from '../model';
import { solve } from './linearSystem';

const simpleInteger = (c: R) => small(c, 12, 1);

// A fit must leave two transition equations beyond its independent coefficients.
// Narrow index templates n and n-1 can therefore be identified one term earlier.
export function integerRecurrences(a: R[], count: number): Model[] {
  const out: Model[] = [];
  if (a.length < 4) return out;

  for (const extra of [0, 1]) {
    const offset = a[0].sub(ONE);
    const term = (i: number) => int(i + 1).powInt(i + 1 + extra).add(offset);
    if (simpleInteger(offset) && a.every((x, i) => x.equals(term(i)))) {
      const power = extra ? 'n^{n+1}' : 'n^n';
      out.push({
        id: 'self-power-' + extra, title: '序号自幂', category: 'exponential',
        latex: 'a_n = ' + expression([[ONE, power], [offset, '']]),
        description: '用项序号作底数，指数取' + (extra ? '项序号加一' : '项序号') + '，再加 ' + offset + '。',
        params: [offset], p: 1, v: a.length - 1, ...indexed(a.length, count, term)
      });
    }
  }
  if (a.length < 5 || new Set(a.map(String)).size < 3) return out;

  type Rule = (length: number, last: R, previous: R) => R;
  function add(id: string, title: string, rhs: string, description: string, params: R[], v: number, rule: Rule) {
    out.push({
      id, title, category: 'recurrence', latex: 'a_n = ' + rhs, description, params, p: params.length, v,
      ...extend(a, count, h => rule(h.length, h[h.length - 1], h[h.length - 2]))
    });
  }

  const firstOrder = a.slice(1).map((y, i) => ({ n: int(i + 2), x: a[i], y }));
  for (const origin of [0, 1, undefined]) {
    const width = origin === undefined ? 3 : 2;
    if (firstOrder.length < width + 2) continue;
    const rows = firstOrder.map(({ n, x, y }) => origin === undefined
      ? [n.mul(x), x, ONE, y] : [n.sub(int(origin)).mul(x), ONE, y]);
    const coeff = solve(rows, width);
    if (!coeff || !coeff.every(simpleInteger) || coeff[0].isZero()) continue;
    const p = coeff[0], q = origin === undefined ? coeff[1] : p.mul(int(-origin));
    const c = coeff[width - 1];
    const multiplier = expression([[p, 'n'], [q, '']]);
    add('index-first', '序号变系数递推', expression([[ONE, '(' + multiplier + ')a_{n-1}'], [c, '']]),
      '前一项的乘数随序号变化，第 n 项的乘数为 ' + multiplier + '，乘完再加 ' + c + '。',
      coeff, firstOrder.length - width, (i, last) => int(i + 1).mul(p).add(q).mul(last).add(c));
    break;
  }

  const pairs = a.slice(2).map((y, i) => ({ n: int(i + 3), x: a[i + 1], previous: a[i], y }));
  if (pairs.filter(({ x, previous }) => !x.add(previous).isZero()).length >= 4) {
    const rows = pairs.map(({ n, x, previous, y }) => {
      const sum = x.add(previous);
      return [n.mul(sum), sum, y];
    });
    const coeff = solve(rows, 2);
    if (coeff && coeff.every(simpleInteger) && !coeff[0].isZero()) {
      const [p, q] = coeff, multiplier = expression([[p, 'n'], [q, '']]);
      const derangement = a[0].isZero() && a[1].equals(ONE) && p.equals(ONE) && q.equals(int(-1));
      add('index-pair', derangement ? '错排数列' : '序号加权的前两项和',
        '(' + multiplier + ')(a_{n-1}+a_{n-2})', '先将前两项相加，再乘以 ' + multiplier + '。',
        coeff, pairs.length - 2, (i, x, y) => int(i + 1).mul(p).add(q).mul(x.add(y)));
    }
  }
  const offset = a[2].sub(a[1].mul(a[0]));
  const products = new Set(pairs.map(({ x, previous }) => x.mul(previous).toString()));
  if (products.size >= 3 && simpleInteger(offset) && pairs.every(({ x, previous, y }) => x.mul(previous).add(offset).equals(y))) {
    add('product-rec', '相邻乘积递推', expression([[ONE, 'a_{n-1}a_{n-2}'], [offset, '']]),
      '前两项相乘，再加 ' + offset + '。', [offset], products.size - 1, (_, x, y) => x.mul(y).add(offset));
  }
  const distinctInputs = new Set(firstOrder.map(({ x }) => x.toString())).size;
  if (distinctInputs < 4) return out;
  const quadratic = solve(firstOrder.map(({ x, y }) => [x, ONE, y.sub(x.mul(x))]), 2);
  if (quadratic && quadratic.every(simpleInteger)) {
    const [p, c] = quadratic;
    add('square-rec', '平方递推', expression([[ONE, 'a_{n-1}^2'], [p, 'a_{n-1}'], [c, '']]),
      '前一项平方后，加上前一项的 ' + p + ' 倍，再加 ' + c + '。', quadratic, distinctInputs - 2,
      (_, x) => x.mul(x.add(p)).add(c));
  }
  return out;
}

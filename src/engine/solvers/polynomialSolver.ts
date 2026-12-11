import { int, ONE, Rational as R, ZERO } from '../rational';
import { differences, expression, indexed, type Model } from '../model';

export function polynomial(a: R[], count: number): Model[] {
  if (a.length > 6) {
    // Every allowed polynomial has degree <= 4, so its fifth difference
    // vanishes on the first six terms. Reject before building a long table.
    let prefix = a.slice(0, 6);
    while (prefix.length > 1) prefix = differences(prefix);
    if (!prefix[0].isZero()) return [];
  }
  const levels = [a];
  for (let k = 0; k <= Math.min(4, a.length - 2); k++) {
    const row = levels[k];
    if (!row.every(x => x.equals(row[0]))) {
      levels.push(differences(row));
      continue;
    }
    // Newton basis B_j(n) = binomial(n-1,j), in ascending powers of n.
    let basis = [ONE];
    const coeff = Array<R>(k + 1).fill(ZERO);
    for (let j = 0; j <= k; j++) {
      basis.forEach((b, i) => { coeff[i] = coeff[i].add(b.mul(levels[j][0])); });
      basis = [...basis, ZERO].map((b, i) => (basis[i - 1] ?? ZERO).sub(b.mul(int(j + 1))).div(int(j + 1)));
    }
    if (k >= 2 && coeff.some(c => c.abs().num > 1000n || c.den > 120n)) return [];
    const latex = 'a_n = ' + expression(coeff.map((c, i): [R, string] => [c, i === 0 ? '' : i === 1 ? 'n' : 'n^{' + i + '}']).reverse());
    const tails = levels.map(r => r[r.length - 1]);
    const rows = levels.map((known, i) => ({ label: i ? i + ' 阶差' : '原数列', known, future: [] as R[] }));
    for (let t = 0; t < count; t++) {
      for (let j = k - 1; j >= 0; j--) tails[j] = tails[j].add(tails[j + 1]);
      rows.forEach((r, i) => r.future.push(tails[i]));
    }
    const title = ['常数数列', '等差数列', '二级等差', '三级等差', '四级等差'][k];
    const description = k ? k + ' 阶相邻差恒为 ' + row[0] + '，从该层逐级累加即可续写。' : '每一项都等于 ' + a[0] + '。';
    return [{
      id: 'poly-' + k, title, category: 'polynomial', latex, description, params: coeff, p: k + 1,
      v: k ? a.length - k : a.length - 1, ...indexed(a.length, count, i => coeff.reduceRight((sum, c) => sum.mul(int(i + 1)).add(c), ZERO)), rows
    }];
  }
  return [];
}

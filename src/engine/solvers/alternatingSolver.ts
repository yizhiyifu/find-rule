import { Rational as R, int, ONE, ZERO } from '../rational';
import { expression, extend, small, type Model } from '../model';
type Op = { m: R; c: R };
function label({ m, c }: Op) {
  const offset = (c.num < 0n ? '' : ' +') + c;
  return m.equals(ONE) ? offset.trim() : ('×' + m + (c.isZero() ? '' : offset));
}

export function alternating(a: R[], count: number, multipliersOnly = false): Model[] {
  const out: Model[] = [];
  for (const period of [2, 3]) {
    if (a.length < 2 * period + 1) continue;
    const groups = Array.from({ length: period }, (_, phase) => a.slice(0, -1)
      .flatMap((x, i) => i % period === phase ? [[x, a[i + 1]]] : []));
    const shared: R[] = [];
    if (!multipliersOnly) for (const pairs of groups) {
      const [x, y] = pairs[0];
      const second = pairs.find(([u]) => !u.equals(x));
      if (second) {
        const m = second[1].sub(y).div(second[0].sub(x));
        if (!m.isZero() && !m.equals(ONE) && small(m, 5, 2) && !shared.some(s => s.equals(m))) shared.push(m);
      }
    }
    function fit(ops: Op[], tag: string) {
      if (ops.slice(1).every(o => o.m.equals(ops[0].m) && o.c.equals(ops[0].c))) return;
      const names = ops.map(label);
      const cases = ops.map((op, i) => expression([[op.m, 'a_n'], [op.c, '']]) +
        ' & n\\equiv ' + ((i + 1) % period) + '\\pmod{' + period + '}');
      out.push({
        id: 'alt-' + period + '-' + tag + '-' + names.join('_'), title: period + ' 步交替运算', category: 'alternating',
        latex: 'a_{n+1}=\\begin{cases}' + cases.join('\\\\') + '\\end{cases}',
        description: '从第一项起依次执行 ' + names.join('、') + '，循环往复。',
        p: period + (tag === 'affine' ? 1 : 0), v: Math.floor((a.length - 1) / period),
        params: ops.flatMap(o => [o.m, o.c]), ...extend(a, count, h => {
          const op = ops[(h.length - 1) % period]; return h[h.length - 1].mul(op.m).add(op.c);
        })
      });
    }
    for (const m of [undefined, ...shared]) {
      let combinations: Op[][] = [[]];
      for (const pairs of groups) {
        const [x, y] = pairs[0];
        const candidates: Op[] = m ? [{ m, c: y.sub(m.mul(x)) }] : [];
        if (!m) {
          if (!multipliersOnly) candidates.push({ m: ONE, c: y.sub(x) });
          const pivot = pairs.find(([u]) => !u.isZero());
          if (pivot) candidates.push({ m: pivot[1].div(pivot[0]), c: ZERO });
        }
        const valid = candidates.filter(o => small(o.c, 12, 4) && small(o.m, 8, 4)
          && pairs.every(([u, v]) => u.mul(o.m).add(o.c).equals(v)));
        combinations = combinations.flatMap(prev => valid.map(o => [...prev, o]));
        if (!combinations.length) break;
      }
      for (const ops of combinations) fit(ops, m ? 'affine' : 'cycle');
    }
  }
  if (!multipliersOnly && a.length >= 5 && !a[1].isZero()) {
    const d = a[1].sub(a[0]), r = a[2].div(a[1]);
    const change = (i: number) => d.add(int(Math.floor(i / 2)));
    if (small(d, 4, 1) && small(r, 6, 1) && !r.isZero() && !r.equals(ONE)
      && a.slice(1).every((v, i) => v.equals(i % 2 ? a[i].mul(r) : a[i].add(change(i))))) {
      out.push({
        id: 'growing-alt', title: '递进加法与乘法交替', category: 'alternating',
        latex: 'a_{2k}=' + expression([[ONE, 'a_{2k-1}'], [ONE, 'k'], [d.sub(ONE), '']]) +
          ',\\quad a_{2k+1}=' + expression([[r, 'a_{2k}']]),
        description: '先加 ' + d + '，再乘 ' + r + '；每轮加数增大 1。', params: [d, r], p: 2, v: Math.floor((a.length - 1) / 2),
        ...extend(a, count, h => h.length % 2 ? h[h.length - 1].add(change(h.length - 1)) : h[h.length - 1].mul(r))
      });
    }
  }
  return out;
}

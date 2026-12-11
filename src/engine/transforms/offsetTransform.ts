import { Rational as R, int } from '../rational';
import { alternating } from '../solvers/alternatingSolver';
import { polynomial } from '../solvers/polynomialSolver';
import { shiftedClassics } from '../notable';
import { forecast, type Model } from '../model';

export function offset(a: R[], count: number): Model[] {
  const out: Model[] = shiftedClassics(a, count);
  for (const k of [-3, -2, -1, 1, 2, 3]) {
    const shift = int(k), b = a.map(x => x.add(shift));
    // A shifted geometric progression is already solved symbolically by exponential().
    const powers = polynomial(b, count).filter(m => m.p >= 3 && /^a_n = n\^\{\d\}$/.test(m.latex!));
    for (const m of [...alternating(b, count, true), ...powers]) {
      const shiftedTerm = (term: string) => '(' + term + (k > 0 ? '+' : '') + k + ')';
      out.push({
        ...m, id: 'offset-' + k + '-' + m.id, category: 'transform', title: '整体平移 ' + (k > 0 ? '+' : '') + k + ' 后的' + m.title,
        latex: m.latex?.replace(/a_n|a_\{n\+1\}/g, shiftedTerm) ?? null, description: '每项先加上 ' + k + '。' + m.description + ' 预测后减去 ' + k + '。',
        rows: undefined, p: m.p + 1, params: [shift, ...m.params], ...forecast(count, function*() {
          for (const term of m.future()) yield term.sub(shift);
        })
      });
    }
  }
  return out;
}

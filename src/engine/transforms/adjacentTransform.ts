import { Rational as R } from '../rational';
import { polynomial } from '../solvers/polynomialSolver';
import { exponential } from '../solvers/exponentialSolver';
import { forecast, type Model } from '../model';

export function adjacent(a: R[], count: number): Model[] {
  const sums = a.slice(1).map((x, i) => x.add(a[i]));
  if (sums.length < 3) return [];
  return [...polynomial(sums, count), ...exponential(sums, count)].filter(m =>
    a.length - (m.p + 1) >= 2 && (m.id === 'exp' ? m.p === 2 : m.p <= 3)).map(m => {
      const prediction = forecast(count, function*() {
        let last = a[a.length - 1];
        for (const sum of m.future()) yield last = sum.sub(last);
      });
      return {
        ...m, id: 'sum-' + m.id, title: '相邻两项之和成' + m.title, category: 'transform',
        description: '先将相邻两项相加。和数列中，' + m.description + ' 用下一组和减去当前末项即可还原。',
        latex: m.latex!.replace('a_n', 'a_n+a_{n+1}'), p: m.p + 1,
        steps: ['按相邻和的规律续写，再依次减去前一项。'],
        rows: [{ label: '原数列', known: a, future: prediction.next }, { label: '相邻和', known: sums, future: m.next }], ...prediction
      };
    });
}

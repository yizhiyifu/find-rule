import { int, Rational as R } from '../rational';
import { forecast, indexed, type Model } from '../model';
import { polynomial } from '../solvers/polynomialSolver';
import { exponential } from '../solvers/exponentialSolver';

export function split(a: R[], count: number): Model[] {
  const results: Model[] = [];
  function paired(i: number) {
    const k = int(Math.floor(i / 2) + 1);
    return i % 2 ? k.powInt(3).add(k) : k.powInt(3);
  }
  if (a.length >= 5 && a.every((x, i) => x.equals(paired(i)))) results.push({
    id: 'paired-cubes', category: 'transform', title: '立方数配对', latex: 'a_{2k-1}=k^3,\\quad a_{2k}=k^3+k',
    description: '第 k 对以 k 的立方开头，后一项比它大 k。', params: [], p: 2, v: Math.floor(a.length / 2),
    ...indexed(a.length, count, paired)
  });
  for (const period of [2, 3]) {
    if (a.length < 3 * period) continue;
    const lanes = Array.from({ length: period }, (_, i) => a.filter((_, j) => j % period === i));
    const models = lanes.map(lane => [...polynomial(lane, count), ...exponential(lane, count)]
      .filter(m => (m.id === 'poly-0' || m.id === 'poly-1' || (m.id === 'exp' && m.p === 2)))[0]);
    if (!models.every((m): m is Model => !!m)) continue;
    const description = models.map((m, i) => '第 ' + (i + 1) + ' 组：' + m.description).join('；');
    const latex = models.map((m, i) => {
      const gap = period - i - 1;
      return 'a_{' + period + 'k' + (gap ? '-' + gap : '') + '}=' + m.latex!.split(' = ')[1].replace(/n/g, 'k');
    }).join(',\\quad ');
    results.push({
      id: 'split-' + period, category: 'transform', title: '按 ' + period + ' 组隔项分拆', latex, description,
      p: models.reduce((s, m) => s + m.p, 0), params: models.flatMap(m => m.params), v: Math.min(...models.map(m => m.v)),
      ...forecast(count, function*() {
        const streams = models.map(m => m.future());
        for (let i = a.length; ; i++) yield streams[i % period].next().value as R;
      })
    });
  }
  return results;
}

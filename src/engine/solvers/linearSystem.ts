import { Rational as R, ZERO } from '../rational';
import { small } from '../model';

// Row reduction over Q. A missing pivot means the coefficients are not identifiable.
export function solve(rows: R[][], width: number): R[] | undefined {
  const pivots: Array<R[] | undefined> = Array(width);
  let coefficients: R[] | undefined;
  for (const equation of rows) {
    if (coefficients) {
      const expected = coefficients.reduce((sum, c, i) => sum.add(c.mul(equation[i])), ZERO);
      if (!expected.equals(equation[width])) return;
      continue;
    }
    let row = equation;
    for (let col = 0; col < width; col++) {
      if (row[col].isZero()) continue;
      const pivot = pivots[col];
      const factor = row[col];
      if (pivot) row = row.map((x, i) => x.sub(factor.mul(pivot[i])));
      else {
        pivots[col] = row.map(x => x.div(factor));
        break;
      }
    }
    if (row.slice(0, width).every(x => x.isZero()) && !row[width].isZero()) return;
    if (pivots.includes(undefined)) continue;
    coefficients = Array<R>(width).fill(ZERO);
    for (let i = width - 1; i >= 0; i--) {
      const pivot = pivots[i]!;
      let value = pivot[width];
      for (let j = i + 1; j < width; j++) value = value.sub(pivot[j].mul(coefficients[j]));
      if (!small(value, 20, 6)) return;
      coefficients[i] = value;
    }
  }
  return coefficients;
}

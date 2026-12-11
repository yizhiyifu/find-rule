function gcd(a: bigint, b: bigint): bigint {
  while (b) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

// Only operations that prove their result is in lowest terms pass this token.
const reducedPair = Symbol('reducedPair');

export class Rational {
  readonly num: bigint;
  readonly den: bigint;
  constructor(num: bigint, den = 1n, normalized?: typeof reducedPair) {
    if (!den) throw new RangeError('分母不能为零');
    const divisor = normalized === reducedPair || den === 1n ? 1n : gcd(num, den) * (den < 0n ? -1n : 1n);
    this.num = num / divisor;
    this.den = den / divisor;
  }
  static fromString(s: string): Rational {
    if (/^[+-]?\d+\/[+-]?\d+$/.test(s)) {
      const [n, d] = s.split('/').map(BigInt);
      return new Rational(n, d);
    }
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)) throw new Error('无效数字');
    const decimals = s.split('.')[1]?.length ?? 0;
    return new Rational(BigInt(s.replace('.', '')), 10n ** BigInt(decimals));
  }
  add(b: Rational) {
    if (b.isZero()) return this;
    if (this.isZero()) return b;
    const common = gcd(this.den, b.den);
    const left = this.den / common;
    const numerator = this.num * (b.den / common) + b.num * left;
    const divisor = gcd(numerator, common);
    return new Rational(numerator / divisor, left * (b.den / divisor), reducedPair);
  }
  sub(b: Rational) { return this.add(b.neg()); }
  mul(b: Rational) {
    // Cross-cancel first. In long fractional recurrences the multiplier often
    // has one-digit components even when the accumulated term has 500 digits.
    const left = gcd(this.num, b.den), right = gcd(b.num, this.den);
    return new Rational((this.num / left) * (b.num / right),
      (this.den / right) * (b.den / left), reducedPair);
  }
  div(b: Rational) { return new Rational(this.num * b.den, this.den * b.num); }
  neg() { return new Rational(-this.num, this.den, reducedPair); }
  abs() { return this.num < 0n ? this.neg() : this; }
  powInt(k: number): Rational {
    if (!Number.isSafeInteger(k)) throw new RangeError('指数须为整数');
    if (k < 0) return ONE.div(this).powInt(-k);
    return new Rational(this.num ** BigInt(k), this.den ** BigInt(k), reducedPair);
  }
  equals(b: Rational) { return this.num === b.num && this.den === b.den; }
  compare(b: Rational) {
    const d = this.num * b.den - b.num * this.den;
    return d < 0n ? -1 : d > 0n ? 1 : 0;
  }
  isInteger() { return this.den === 1n; }
  isZero() { return this.num === 0n; }
  toString() { return this.isInteger() ? String(this.num) : this.num + '/' + this.den; }
  toLatex() {
    return this.isInteger() ? String(this.num) :
      (this.num < 0n ? '-' : '') + '\\frac{' + this.abs().num + '}{' + this.den + '}';
  }
  toNumber() {
    const n = Number(this.num), d = Number(this.den);
    if (Number.isFinite(n) && Number.isFinite(d)) return n / d;
    const numerator = this.abs().num.toString(), denominator = this.den.toString();
    const mantissa = (digits: string) => Number(digits[0] + '.' + digits.slice(1, 18));
    const quotient = mantissa(numerator) / mantissa(denominator);
    return Number(quotient + 'e' + (numerator.length - denominator.length)) * (this.num < 0n ? -1 : 1);
  }
  decimal(): string {
    let d = this.den;
    while (d % 2n === 0n) d /= 2n;
    while (d % 5n === 0n) d /= 5n;
    if (d !== 1n || this.isInteger()) return this.toString();
    const n = this.abs().num;
    let result = (this.num < 0n ? '-' : '') + (n / this.den) + '.';
    for (let r = n % this.den; r; r %= this.den) {
      r *= 10n;
      result += r / this.den;
    }
    return result;
  }
}
export const int = (n: number) => new Rational(BigInt(n));
export const ZERO = int(0), ONE = int(1);

/*
 * Math.sumPrecise compatibility implementation adapted from the TC39
 * proposal-math-sum polyfill by Kevin Gibbons.
 * Source: https://github.com/tc39/proposal-math-sum
 * Copyright (c) 2024 Kevin Gibbons
 * Licensed under the BSD 3-Clause License; see THIRD_PARTY_NOTICES.md.
 */

const MAX_DOUBLE = 1.79769313486231570815e308;
const PENULTIMATE_DOUBLE = 1.79769313486231550856e308;
const MAX_ULP = MAX_DOUBLE - PENULTIMATE_DOUBLE;

function twoSum(x: number, y: number): { hi: number; lo: number } {
  const hi = x + y;
  const lo = y - (hi - x);
  return { hi, lo };
}

function preciseSum(iterable: Iterable<number>): number {
  const partials: number[] = [];
  let overflow = 0;
  const iterator = iterable[Symbol.iterator]();
  const next = iterator.next.bind(iterator);

  function drainNonFiniteValue(current: number): number {
    while (true) {
      const item = next();
      if (item.done) return current;
      const value = item.value;
      if (!Number.isFinite(value) && !Object.is(value, current)) current = NaN;
    }
  }

  while (true) {
    const item = next();
    if (item.done) return -0;
    const value = item.value;
    if (!Object.is(value, -0)) {
      if (!Number.isFinite(value)) return drainNonFiniteValue(value);
      partials.push(value);
      break;
    }
  }

  while (true) {
    const item = next();
    if (item.done) break;
    let x = item.value;
    if (!Number.isFinite(x)) return drainNonFiniteValue(x);

    let used = 0;
    for (let y of partials) {
      if (Math.abs(x) < Math.abs(y)) [x, y] = [y, x];
      let { hi, lo } = twoSum(x, y);
      if (Math.abs(hi) === Infinity) {
        const sign = hi === Infinity ? 1 : -1;
        overflow += sign;
        if (Math.abs(overflow) >= 2 ** 53) throw new RangeError("Math.sumPrecise overflow");
        x = (x - sign * 2 ** 1023) - sign * 2 ** 1023;
        if (Math.abs(x) < Math.abs(y)) [x, y] = [y, x];
        ({ hi, lo } = twoSum(x, y));
      }
      if (lo !== 0) {
        partials[used] = lo;
        used++;
      }
      x = hi;
    }
    partials.length = used;
    if (x !== 0) partials.push(x);
  }

  let n = partials.length - 1;
  let hi = 0;
  let lo = 0;

  if (overflow !== 0) {
    const nextPartial = n >= 0 ? partials[n] : 0;
    n--;
    if (Math.abs(overflow) > 1 ||
        (overflow > 0 && nextPartial > 0) ||
        (overflow < 0 && nextPartial < 0)) {
      return overflow > 0 ? Infinity : -Infinity;
    }
    ({ hi, lo } = twoSum(overflow * 2 ** 1023, nextPartial / 2));
    lo *= 2;
    if (Math.abs(2 * hi) === Infinity) {
      if (hi > 0) {
        if (hi === 2 ** 1023 && lo === -(MAX_ULP / 2) && n >= 0 && partials[n] < 0) return MAX_DOUBLE;
        return Infinity;
      }
      if (hi === -(2 ** 1023) && lo === MAX_ULP / 2 && n >= 0 && partials[n] > 0) return -MAX_DOUBLE;
      return -Infinity;
    }
    if (lo !== 0) {
      partials[n + 1] = lo;
      n++;
      lo = 0;
    }
    hi *= 2;
  }

  while (n >= 0) {
    const x = hi;
    const y = partials[n];
    n--;
    ({ hi, lo } = twoSum(x, y));
    if (lo !== 0) break;
  }

  if (n >= 0 && ((lo < 0 && partials[n] < 0) || (lo > 0 && partials[n] > 0))) {
    const y = lo * 2;
    const x = hi + y;
    const yr = x - hi;
    if (y === yr) hi = x;
  }
  return hi;
}

export function sumPrecise(iterable: Iterable<number>): number {
  if (iterable == null || typeof (iterable as Iterable<number>)[Symbol.iterator] !== "function") {
    throw new TypeError("Math.sumPrecise requires an iterable");
  }
  function* checkedNumbers(): Generator<number> {
    for (const value of iterable) {
      if (typeof value !== "number") throw new TypeError("Math.sumPrecise accepts only numbers");
      yield value;
    }
  }
  return preciseSum(checkedNumbers());
}

type MathWithSumPrecise = Math & { sumPrecise?: (numbers: Iterable<number>) => number };

export function installMathSumPrecise(): void {
  const target = Math as MathWithSumPrecise;
  if (typeof target.sumPrecise === "function") return;
  Object.defineProperty(target, "sumPrecise", {
    configurable: true,
    writable: true,
    value: sumPrecise,
  });
}

installMathSumPrecise();

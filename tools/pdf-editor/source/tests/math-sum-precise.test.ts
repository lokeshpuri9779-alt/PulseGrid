import { describe, expect, it } from "vitest";
import { sumPrecise } from "../src/math-sum-precise";

describe("Math.sumPrecise compatibility", () => {
  it("preserves low-order values during cancellation", () => {
    expect(sumPrecise([1e20, 0.1, -1e20])).toBe(0.1);
  });

  it("returns the correctly rounded sum of decimal inputs", () => {
    expect(sumPrecise([0.1, 0.2])).toBe(0.30000000000000004);
  });

  it("returns negative zero for an empty iterable", () => {
    expect(Object.is(sumPrecise([]), -0)).toBe(true);
  });

  it("handles NaN and infinities", () => {
    expect(Number.isNaN(sumPrecise([Infinity, -Infinity]))).toBe(true);
    expect(sumPrecise([Infinity, Infinity])).toBe(Infinity);
    expect(sumPrecise([-Infinity, -Infinity])).toBe(-Infinity);
    expect(Number.isNaN(sumPrecise([NaN, 1]))).toBe(true);
  });

  it("rejects non-number values", () => {
    expect(() => sumPrecise([1, "2"] as unknown as Iterable<number>)).toThrow(TypeError);
  });
});

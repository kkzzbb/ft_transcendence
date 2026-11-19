import { describe, expect, it } from "vitest";
import { FixedStep } from "./fixedStep.ts";

describe("FixedStep", () => {
  it("runs one step per dt of elapsed time and carries the rest over", () => {
    const stepper = new FixedStep(0.1, 5);
    expect(stepper.advance(0.25)).toBe(2);
    expect(stepper.advance(0.06)).toBe(1); // 0.05 left over + 0.06
    expect(stepper.advance(0)).toBe(0);
  });

  it("caps the steps and drops the backlog when far behind", () => {
    const stepper = new FixedStep(0.1, 3);
    expect(stepper.advance(10)).toBe(3);
    expect(stepper.advance(0)).toBe(0);
  });

  it("ignores negative time", () => {
    expect(new FixedStep(0.1, 3).advance(-1)).toBe(0);
  });

  it("rejects a bad configuration", () => {
    expect(() => new FixedStep(0, 3)).toThrow(RangeError);
    expect(() => new FixedStep(0.1, 0)).toThrow(RangeError);
    expect(() => new FixedStep(Number.NaN, 3)).toThrow(RangeError);
  });
});

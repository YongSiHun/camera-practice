import { describe, it, expect } from "vitest";
import {
  defaults,
  ev100,
  angleOfView,
  crop,
  optics,
  ndTime,
  videoTime,
  opticalStops,
  autoExposure,
  outputStops,
} from "../src/domain";
import { backup, restore, useData } from "../src/store";
import { lessons } from "../src/content.mjs";
import { calculators } from "../src/calculators.mjs";
describe("촬영 모델", () => {
  it("EV와 ISO 독립 광량", () => {
    expect(ev100(8, 1 / 128)).toBe(13);
    expect(opticalStops({ ...defaults, iso: 6400 })).toBe(
      opticalStops(defaults),
    );
  });
  it("화각과 크롭", () => {
    expect(angleOfView(36, 50)).toBeCloseTo(39.598, 2);
    expect(crop(18, 12)).toBe(2);
  });
  it("심도와 과초점", () => {
    const d = optics(50, 8, 5, 0.03);
    expect(d.hyper).toBeCloseTo(10.467, 2);
    expect(d.near).toBeCloseTo(3.39, 2);
    expect(d.far).toBeCloseTo(9.53, 2);
    expect(optics(50, 8, 11, 0.03).far).toBe(Infinity);
  });
  it("ND와 셔터각", () => {
    expect(ndTime(1 / 125, 3)).toBe(8 / 125);
    expect(videoTime(24, 180)).toBe(1 / 48);
  });
  it.each(["A", "S", "P", "AUTO"])("%s 자동 노출", (mode) => {
    const c = autoExposure({ ...defaults, mode, ev: 12 });
    expect(Math.abs(outputStops(c))).toBeLessThan(0.1);
    if (mode === "A") expect(c.aperture).toBe(defaults.aperture);
    if (mode === "S") expect(c.time).toBe(defaults.time);
  });
  it("백업 복원", () => {
    const data = {
      ...useData.getState().data,
      completed: ["exposure"],
      presets: [{ name: "야간", camera: defaults }],
    };
    expect(restore(backup(data))).toEqual(data);
    expect(() => restore("{}")).toThrow();
  });
  it("학습 데이터", () => {
    expect(lessons).toHaveLength(15);
    expect(calculators).toHaveLength(20);
    for (const l of lessons) expect(l.choices[l.answer]).toBeTruthy();
  });
});

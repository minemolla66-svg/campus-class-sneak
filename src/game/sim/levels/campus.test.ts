import { describe, expect, it } from "vitest";
import { FIRST_LEVELS } from "./first-chapter";
import { neighborhoodHomes } from "./campus";
import { stepMotion } from "../physics";

describe("bounded campaign neighborhood", () => {
  it("gives level one a larger neighborhood, not a 300 metre city", () => {
    const level = FIRST_LEVELS[0];
    expect(level?.width).toBe(96);
    expect(level?.height).toBe(65.5);
    expect(level?.zones.some((zone) => zone.label === "পাড়ার প্রধান রাস্তা")).toBe(true);
  });

  it("keeps all six homes within the neighborhood and shares their colliders", () => {
    for (const level of FIRST_LEVELS) {
      const homes = neighborhoodHomes(level.width, level.height);
      expect(homes).toHaveLength(6);
      for (const rect of homes) {
        expect(rect.x0).toBeGreaterThan(0);
        expect(rect.x1).toBeLessThan(level.width);
        expect(rect.z0).toBeGreaterThan(22);
        expect(rect.z1).toBeLessThan(level.height);
        expect(level.barriers.some((barrier) => JSON.stringify(barrier.rect) === JSON.stringify(rect))).toBe(true);
      }
    }
  });

  it("allows travel along the new road but prevents leaving the neighborhood", () => {
    let state = { position: { x: 30, z: 39 }, velocity: { x: 0, z: 0 } };
    for (let frame = 0; frame < 600; frame += 1) {
      state = stepMotion(state, { x: 1, z: 0 }, 8, 1 / 60, 0.3, 96, 65.5, []);
    }
    expect(state.position.x).toBeGreaterThan(80);
    expect(state.position.x).toBeLessThanOrEqual(95.7);
    expect(state.position.z).toBe(39);
  });
});
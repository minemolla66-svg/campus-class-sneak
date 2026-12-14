import { describe, expect, it } from "vitest";
import { collisionWithTraffic, createTraffic, stepTraffic } from "./traffic";

describe("living traffic", () => {
  it("moves vehicles deterministically", () => {
    const state = createTraffic(4);
    const initial = state.vehicles.map((vehicle) => ({ ...vehicle.position }));
    stepTraffic(state, 1);
    expect(state.vehicles.some((vehicle, index) => (
      vehicle.position.x !== initial[index]?.x || vehicle.position.z !== initial[index]?.z
    ))).toBe(true);
  });

  it("detects player traffic collisions", () => {
    const state = createTraffic(1);
    const vehicle = state.vehicles[0];
    if (vehicle !== undefined) {
      vehicle.position = { x: 10, z: 10 };
      expect(collisionWithTraffic(vehicle, { x: 10, z: 10 })).toBe(true);
    }
  });
});

import { describe, expect, it } from "vitest";
import { stepMotion } from "./physics";

describe("phone-friendly character movement", () => {
  it("accelerates toward a walk instead of instantly reaching full speed", () => {
    const state = stepMotion({ position: { x: 2, z: 2 }, velocity: { x: 0, z: 0 } }, { x: 0, z: 1 }, 2.5, 0.05, 0.2, 24, 16, []);
    expect(state.velocity.z).toBeGreaterThan(0);
    expect(state.velocity.z).toBeLessThan(2.5);
  });

  it("brakes gradually when the player releases the controls", () => {
    const state = stepMotion({ position: { x: 2, z: 2 }, velocity: { x: 0, z: 2.5 } }, { x: 0, z: 0 }, 2.5, 0.05, 0.2, 24, 16, []);
    expect(state.velocity.z).toBeGreaterThan(0);
    expect(state.velocity.z).toBeLessThan(2.5);
  });

  it("slides along a wall instead of sticking or passing through it", () => {
    const wall = { x0: 1.5, z0: 0, x1: 2, z1: 12 };
    let state = { position: { x: 1, z: 2 }, velocity: { x: 0, z: 0 } };
    for (let frame = 0; frame < 40; frame += 1) {
      state = stepMotion(state, { x: 1, z: 1 }, 2, 0.05, 0.2, 24, 16, [wall]);
    }
    expect(state.position.x).toBeLessThanOrEqual(1.3);
    expect(state.position.z).toBeGreaterThan(3);
  });
});
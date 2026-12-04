import { describe, expect, it } from "vitest";
import { cameraMovement, keyboardInput } from "./input";

describe("camera-relative inputs", () => {
  it("moves keyboard W toward the fixed camera's forward direction", () => {
    const input = keyboardInput(new Set(["KeyW"]));
    expect(cameraMovement(input.forward, input.right).x).toBeLessThan(0);
    expect(cameraMovement(input.forward, input.right).z).toBeLessThan(0);
  });
  it("moves keyboard D right on the angled camera", () => {
    const input = keyboardInput(new Set(["KeyD"]));
    expect(cameraMovement(input.forward, input.right).x).toBeGreaterThan(0);
    expect(cameraMovement(input.forward, input.right).z).toBeLessThan(0);
  });
  it("uses the same vector and speed limit for touch", () => {
    expect(cameraMovement(1, 0)).toEqual(cameraMovement(keyboardInput(new Set(["ArrowUp"])).forward, 0));
    const diagonal = cameraMovement(1, 1);
    expect(Math.hypot(diagonal.x, diagonal.z)).toBeCloseTo(1);
  });
});
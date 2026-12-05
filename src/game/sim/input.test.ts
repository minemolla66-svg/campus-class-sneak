import { describe, expect, it } from "vitest";
import { cameraMovement, keyboardInput, stickInput, STICK_RADIUS } from "./input";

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
  it("moves W away from the camera after the player turns it", () => {
    const behindSouth = cameraMovement(1, 0, 0);
    expect(behindSouth.x).toBeCloseTo(0);
    expect(behindSouth.z).toBeCloseTo(-1);
    const turned = cameraMovement(1, 0, Math.PI / 2);
    expect(turned.x).toBeCloseTo(-1);
    expect(turned.z).toBeCloseTo(0);
  });
});

describe("touch joystick", () => {
  it("ignores a small accidental thumb shift", () => {
    expect(stickInput(3, -3)).toEqual({ forward: 0, right: 0, run: false, brake: false });
  });
  it("walks at half push and runs only when pushed to the edge", () => {
    const half = stickInput(0, -STICK_RADIUS / 2);
    expect(half.forward).toBeGreaterThan(0.3);
    expect(half.forward).toBeLessThan(0.6);
    expect(half.run).toBe(false);
    expect(stickInput(0, -STICK_RADIUS).run).toBe(true);
    expect(stickInput(0, -STICK_RADIUS).forward).toBeCloseTo(1);
  });
  it("pushing up means forward and right means right", () => {
    expect(stickInput(STICK_RADIUS, 0).right).toBeCloseTo(1);
    expect(stickInput(0, STICK_RADIUS).forward).toBeCloseTo(-1);
  });
});

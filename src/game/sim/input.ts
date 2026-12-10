import type { Vec2 } from "./types";

export interface GameInput {
  forward: number;
  right: number;
  run: boolean;
  brake?: boolean;
}

/** Starting camera heading (radians); the camera sits behind the player along (sin, cos) of this angle. */
export const DEFAULT_CAMERA_YAW = 0.675;

export function cameraMovement(forward: number, right: number, yaw = DEFAULT_CAMERA_YAW): Vec2 {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  const x = right * cos - forward * sin;
  const z = -right * sin - forward * cos;
  const magnitude = Math.max(1, Math.hypot(x, z));
  return { x: x / magnitude, z: z / magnitude };
}

export interface EyeDirection {
  x: number;
  y: number;
  z: number;
}

export function eyeDirection(yaw: number, pitch: number): EyeDirection {
  return { x: -Math.sin(yaw) * Math.cos(pitch), y: Math.sin(pitch), z: -Math.cos(yaw) * Math.cos(pitch) };
}

export function keyboardInput(keys: ReadonlySet<string>): GameInput {
  return {
    forward: Number(keys.has("KeyW") || keys.has("ArrowUp")) - Number(keys.has("KeyS") || keys.has("ArrowDown")),
    right: Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft")),
    run: keys.has("ShiftLeft") || keys.has("ShiftRight"),
    brake: keys.has("Space"),
  };
}
/** Touch joystick feel. */
export const STICK_RADIUS = 46;
export const STICK_DEADZONE = 0.15;
export const STICK_RUN = 0.9;

// Map a thumb offset in pixels (screen y grows downward) to analog movement input.
export function stickInput(dx: number, dy: number): GameInput {
  const length = Math.hypot(dx, dy);
  const raw = Math.min(1, length / STICK_RADIUS);
  if (raw < STICK_DEADZONE || length === 0) {
    return { forward: 0, right: 0, run: false, brake: false };
  }
  const strength = (raw - STICK_DEADZONE) / (1 - STICK_DEADZONE);
  return { forward: -dy / length * strength, right: dx / length * strength, run: raw >= STICK_RUN, brake: false };
}

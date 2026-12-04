import type { Vec2 } from "./types";

export interface GameInput {
  forward: number;
  right: number;
  run: boolean;
}

export function cameraMovement(forward: number, right: number): Vec2 {
  const x = right * 0.780869 - forward * 0.624695;
  const z = -right * 0.624695 - forward * 0.780869;
  const magnitude = Math.max(1, Math.hypot(x, z));
  return { x: x / magnitude, z: z / magnitude };
}

export function keyboardInput(keys: ReadonlySet<string>): GameInput {
  return {
    forward: Number(keys.has("KeyW") || keys.has("ArrowUp")) - Number(keys.has("KeyS") || keys.has("ArrowDown")),
    right: Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft")),
    run: keys.has("ShiftLeft") || keys.has("ShiftRight"),
  };
}
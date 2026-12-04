import { circleHitsRect } from "./geometry";
import type { Rect, Vec2 } from "./types";

export interface MotionState {
  position: Vec2;
  velocity: Vec2;
}

export const PLAYER_ACCELERATION = 9;
export const PLAYER_BRAKING = 15;

export function stepMotion(
  state: MotionState,
  direction: Vec2,
  maxSpeed: number,
  dt: number,
  radius: number,
  width: number,
  height: number,
  barriers: Array<Rect>,
): MotionState {
  const delta = Math.min(Math.max(dt, 0), 0.05);
  const inputLength = Math.hypot(direction.x, direction.z);
  const inputScale = inputLength > 1 ? 1 / inputLength : 1;
  const desiredX = direction.x * inputScale * maxSpeed;
  const desiredZ = direction.z * inputScale * maxSpeed;
  const response = 1 - Math.exp(-(inputLength > 0.001 ? PLAYER_ACCELERATION : PLAYER_BRAKING) * delta);
  let velocityX = state.velocity.x + (desiredX - state.velocity.x) * response;
  let velocityZ = state.velocity.z + (desiredZ - state.velocity.z) * response;
  const nextX = state.position.x + velocityX * delta;
  const clampedX = Math.max(radius, Math.min(width - radius, nextX));
  let positionX = state.position.x;
  let positionZ = state.position.z;
  if (clampedX === nextX && !barriers.some((barrier) => circleHitsRect({ x: clampedX, z: positionZ }, radius, barrier))) {
    positionX = clampedX;
  } else {
    velocityX = 0;
  }
  const nextZ = positionZ + velocityZ * delta;
  const clampedZ = Math.max(radius, Math.min(height - radius, nextZ));
  if (clampedZ === nextZ && !barriers.some((barrier) => circleHitsRect({ x: positionX, z: clampedZ }, radius, barrier))) {
    positionZ = clampedZ;
  } else {
    velocityZ = 0;
  }
  return { position: { x: positionX, z: positionZ }, velocity: { x: velocityX, z: velocityZ } };
}
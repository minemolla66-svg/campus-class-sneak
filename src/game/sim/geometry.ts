import type { Rect, Vec2 } from "./types";

export function v(x: number, z: number): Vec2 {
  return { x, z };
}

export function r(x0: number, z0: number, x1: number, z1: number): Rect {
  return { x0, z0, x1, z1 };
}

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

export function inRect(p: Vec2, rect: Rect, pad = 0): boolean {
  return p.x >= rect.x0 - pad && p.x <= rect.x1 + pad && p.z >= rect.z0 - pad && p.z <= rect.z1 + pad;
}

export function circleHitsRect(p: Vec2, radius: number, rect: Rect): boolean {
  const cx = Math.max(rect.x0, Math.min(p.x, rect.x1));
  const cz = Math.max(rect.z0, Math.min(p.z, rect.z1));
  return Math.hypot(p.x - cx, p.z - cz) < radius;
}

// Segment a-b against an axis-aligned rect (slab test).
export function segmentHitsRect(a: Vec2, b: Vec2, rect: Rect): boolean {
  let t0 = 0;
  let t1 = 1;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const checks: Array<[number, number]> = [
    [-dx, a.x - rect.x0],
    [dx, rect.x1 - a.x],
    [-dz, a.z - rect.z0],
    [dz, rect.z1 - a.z],
  ];
  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) {
        return false;
      }
    } else {
      const t = q / p;
      if (p < 0) {
        t0 = Math.max(t0, t);
      } else {
        t1 = Math.min(t1, t);
      }
      if (t0 > t1) {
        return false;
      }
    }
  }
  return true;
}

export function angleTo(from: Vec2, to: Vec2): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

export function angleDiff(a: number, b: number): number {
  let d = a - b;
  while (d > Math.PI) {
    d -= Math.PI * 2;
  }
  while (d < -Math.PI) {
    d += Math.PI * 2;
  }
  return d;
}

export function rectCenter(rect: Rect): Vec2 {
  return { x: (rect.x0 + rect.x1) / 2, z: (rect.z0 + rect.z1) / 2 };
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return (): number => {
    a = (a + 1_831_565_813) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

import { r } from "../geometry";
import type { Barrier, BarrierLook } from "../types";

const T = 0.3;

// Horizontal wall along z from x0 to x1, leaving the given [a, b] gaps open.
export function hwall(
  id: string,
  z: number,
  x0: number,
  x1: number,
  gaps: Array<[number, number]>,
  look: BarrierLook = "wall",
  blocksSight = true,
): Array<Barrier> {
  const out: Array<Barrier> = [];
  let cur = x0;
  const sorted = gaps.toSorted((a, b) => a[0] - b[0]);
  sorted.forEach(([a, b], i) => {
    if (a > cur) {
      out.push({ id: `${id}-${i}`, rect: r(cur, z - T / 2, a, z + T / 2), look, blocksSight });
    }
    cur = b;
  });
  if (cur < x1) {
    out.push({ id: `${id}-end`, rect: r(cur, z - T / 2, x1, z + T / 2), look, blocksSight });
  }
  return out;
}

export function vwall(id: string, x: number, z0: number, z1: number, look: BarrierLook = "wall"): Barrier {
  return { id, rect: r(x - T / 2, z0, x + T / 2, z1), look, blocksSight: true };
}

export function door(id: string, x0: number, x1: number, z: number, openFlag: string, look: BarrierLook = "door"): Barrier {
  return { id, rect: r(x0, z - T / 2, x1, z + T / 2), look, blocksSight: true, openFlag };
}

// Rows of class benches: each segment [x0, x1] at every z.
export function benches(id: string, zs: Array<number>, segments: Array<[number, number]>): Array<Barrier> {
  const out: Array<Barrier> = [];
  zs.forEach((z, i) => {
    segments.forEach(([a, b], j) => {
      out.push({ id: `${id}-${i}-${j}`, rect: r(a, z, b, z + 0.25), look: "bench", blocksSight: false });
    });
  });
  return out;
}

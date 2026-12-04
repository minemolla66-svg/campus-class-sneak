export type Timing = "green" | "yellow" | "red";
export type Shot = "tap" | "ground" | "loft";
export type Batter = "rafi" | "motu";

export interface ShotResult {
  runs: number;
  out: boolean;
  text: string;
}

export const GREEN_WIDTH = 0.16;
export const YELLOW_WIDTH = 0.14;

/** p is the marker position 0..1; the green band sits in the middle. */
export function classifyTiming(p: number, greenScale = 1): Timing {
  const d = Math.abs(p - 0.5);
  const g = (GREEN_WIDTH * greenScale) / 2;
  if (d <= g) {
    return "green";
  }
  if (d <= g + YELLOW_WIDTH) {
    return "yellow";
  }
  return "red";
}

/** The plan's timing table (same in every match). Motu hits harder but runs slowly. */
export function resolveShot(shot: Shot, timing: Timing, rng: () => number, batter: Batter = "rafi"): ShotResult {
  const motu = batter === "motu";
  if (timing === "green") {
    if (shot === "tap") {
      return { runs: 1, out: false, text: "সুন্দর সিঙ্গেল!" };
    }
    if (shot === "ground") {
      return { runs: 4, out: false, text: "চার! মাটি ঘেঁষে বাউন্ডারি!" };
    }
    return { runs: 6, out: false, text: "ছক্কা!!" };
  }
  if (timing === "yellow") {
    if (shot === "tap") {
      const runs = !motu && rng() < 0.5 ? 1 : 0;
      return { runs, out: false, text: runs === 1 ? "কোনোমতে এক রান" : "ডট বল" };
    }
    if (shot === "ground") {
      const runs = rng() < 0.5 ? 1 : 2;
      return { runs, out: false, text: `${runs} রান` };
    }
    const catchChance = motu ? 0.15 : 0.3;
    if (rng() < catchChance) {
      return { runs: 0, out: true, text: "ক্যাচ! আউট!" };
    }
    return { runs: 2, out: false, text: "উঁচু শট, দুই রান" };
  }
  if (shot === "tap") {
    return { runs: 0, out: false, text: "ডট বল" };
  }
  if (shot === "ground") {
    const runs = rng() < 0.5 ? 0 : 1;
    return { runs, out: false, text: runs === 1 ? "এজ লেগে এক রান" : "এজ! ডট বল" };
  }
  if (rng() < 0.7) {
    return { runs: 0, out: true, text: "ক্যাচ! আউট!" };
  }
  return { runs: 1, out: false, text: "ভাগ্য ভালো, এক রান" };
}

export type Line = "off" | "middle" | "leg";
export type Length = "full" | "good" | "short";
export type BowlerStyle = "fast" | "spin";

/** Opponent batting against our bowler. */
export function resolveDelivery(
  o: { style: BowlerStyle; line: Line; length: Length; timing: Timing; lastOver: boolean },
  rng: () => number,
): ShotResult {
  let quality = o.timing === "green" ? 2 : o.timing === "yellow" ? 1 : 0;
  if (o.length === "good") {
    quality += 1;
  }
  if (o.length === "short" && o.style === "spin") {
    quality -= 1;
  }
  if (o.line === "middle") {
    quality += 0.5;
  }
  let wicket = quality >= 3 ? 0.22 : quality >= 2 ? 0.1 : 0.03;
  if (o.style === "spin" && o.lastOver) {
    wicket += 0.12;
  }
  if (rng() < wicket) {
    return { runs: 0, out: true, text: "উইকেট!" };
  }
  const roll = rng();
  const fastCut = o.style === "fast" ? 0.15 : 0;
  if (quality >= 3) {
    return roll < 0.6 + fastCut ? { runs: 0, out: false, text: "ডট বল!" } : { runs: 1, out: false, text: "এক রান" };
  }
  if (quality >= 2) {
    if (roll < 0.4 + fastCut) {
      return { runs: 0, out: false, text: "ডট বল" };
    }
    return roll < 0.85 ? { runs: 1, out: false, text: "এক রান" } : { runs: 2, out: false, text: "দুই রান" };
  }
  if (roll < 0.25) {
    return { runs: 1, out: false, text: "এক রান" };
  }
  return roll < 0.7 ? { runs: 4, out: false, text: "চার মেরে দিল!" } : { runs: 6, out: false, text: "ছক্কা হজম!" };
}

/** Each retry after a loss starts a little easier. */
export function retryTarget(target: number, retries: number): number {
  return Math.max(6, target - retries * 2);
}

import type { StarRule } from "./types";

export interface RunStats {
  reachedMatch: boolean;
  wonMatch: boolean;
  maxMeter: number;
  escapeSeconds: number;
  sleeperWoke: boolean;
  catches: number;
  routeRoof: boolean;
}

export const FAST_EXIT_SECONDS = 360;

export function thirdStar(rule: StarRule, s: RunStats): boolean {
  switch (rule) {
    case "noSuspicion":
      return s.maxMeter <= 25;
    case "fastExit":
      return s.escapeSeconds <= FAST_EXIT_SECONDS;
    case "sleeperCalm":
      return !s.sleeperWoke;
    case "noCatch":
      return s.catches === 0;
    case "roofRoute":
      return s.routeRoof;
  }
  return false;
}

export function computeStars(rule: StarRule, s: RunStats): [boolean, boolean, boolean] {
  return [s.reachedMatch, s.wonMatch, thirdStar(rule, s)];
}

export interface SaveData {
  unlocked: number;
  stars: Record<string, [boolean, boolean, boolean]>;
  coins: number;
  rep: number;
}

export const EMPTY_SAVE: SaveData = { unlocked: 1, stars: {}, coins: 0, rep: 50 };

// Best stars per slot are kept across replays.
export function mergeStars(
  prev: [boolean, boolean, boolean] | undefined,
  next: [boolean, boolean, boolean],
): [boolean, boolean, boolean] {
  if (prev === undefined) {
    return next;
  }
  return [prev[0] || next[0], prev[1] || next[1], prev[2] || next[2]];
}

// Back in class on time: reputation up; each catch costs reputation.
export function nextReputation(rep: number, catches: number): number {
  return Math.max(0, Math.min(100, rep + 10 - catches * 5));
}

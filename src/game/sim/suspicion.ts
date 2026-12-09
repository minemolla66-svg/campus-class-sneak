import type { Move } from "./types";

// Suspicion changes from the plan's table ("সন্দেহ বাড়া-কমা"). Rates are per second while they apply; one-shots are instant.
export const SUSPICION = {
  walk: 5,
  run: 15,
  breakItem: 25,
  faceToFace: 15,
  hide: -10,
  stone: -20,
  chocolate: -25,
  teacherMove: 37.5,
  decay: -3,
} as const;

export const CHASE_GIVE_UP_SECONDS = 8;
export const FACE_TO_FACE_RANGE = 2;
export const TEACHER_CYCLE_SECONDS = 20;
export const TEACHER_WRITES_SECONDS = 14;
export const TEACHER_WARNING_SECONDS = 3.5;

export type AlertLevel = "green" | "yellow" | "orange" | "red" | "black";

export function alertLevel(meter: number, touched = false): AlertLevel {
  if (meter >= 100 && touched) {
    return "black";
  }
  if (meter > 75) {
    return "red";
  }
  if (meter > 50) {
    return "orange";
  }
  if (meter > 25) {
    return "yellow";
  }
  return "green";
}

export const ALERT_LABEL: Record<AlertLevel, string> = {
  green: "টহল",
  yellow: "সন্দেহ",
  orange: "খোঁজা",
  red: "ধাওয়া",
  black: "ধরা!",
};

export interface Perception {
  seen: boolean;
  heard: boolean;
  close: boolean;
  move: Move;
  hidden: boolean;
  // Friend weakness and reputation multiplier.
  mult: number;
}

// Suspicion change per second.
export function suspicionRate(p: Perception): number {
  if (p.seen && p.close) {
    return SUSPICION.faceToFace * p.mult;
  }
  if (p.seen || p.heard) {
    if (p.move === "run") {
      return SUSPICION.run * p.mult;
    }
    if (p.move === "walk" || p.seen) {
      return SUSPICION.walk * p.mult;
    }
    return 0;
  }
  if (p.hidden) {
    return SUSPICION.hide;
  }
  return SUSPICION.decay;
}

export function clampMeter(m: number): number {
  return Math.max(0, Math.min(100, m));
}

export type CaughtOutcome = "situps" | "motherCall";

// Kept for the legacy catch flow until its UI and simulation state are migrated together.
export function caughtOutcome(catchCount: number): CaughtOutcome {
  return catchCount >= 3 ? "motherCall" : "situps";
}

export const SITUPS_TAPS = 20;
export const SITUPS_SECONDS = 15;

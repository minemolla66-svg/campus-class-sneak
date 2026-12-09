import { describe, expect, it } from "vitest";

import { classifyTiming, resolveShot } from "./cricket";
import { level1 } from "./levels/level1";
import { computeStars } from "./progress";
import {
  alertLevel,
  caughtOutcome,
  CHASE_GIVE_UP_SECONDS,
  SITUPS_SECONDS,
  SITUPS_TAPS,
  SUSPICION,
  TEACHER_CYCLE_SECONDS,
  TEACHER_WARNING_SECONDS,
  TEACHER_WRITES_SECONDS,
} from "./suspicion";

describe("plan v3 rules", () => {
  it("provides at least ten minutes of level-one content", () => {
    expect(level1.minutes).toBeGreaterThanOrEqual(10);
    expect(level1.returnTime).toBe(60);
  });
  it("uses green, yellow, orange, red, then contact at 100 for capture", () => {
    expect(alertLevel(25)).toBe("green");
    expect(alertLevel(26)).toBe("yellow");
    expect(alertLevel(51)).toBe("orange");
    expect(alertLevel(76)).toBe("red");
    expect(alertLevel(100)).toBe("red");
    expect(alertLevel(100, true)).toBe("black");
  });
  it("abandons a chase after eight seconds out of sight", () => {
    expect(CHASE_GIVE_UP_SECONDS).toBe(8);
  });
  it("uses reduced close-range and teacher movement suspicion with a longer turn warning", () => {
    expect(SUSPICION.faceToFace).toBe(15);
    expect(SUSPICION.teacherMove).toBe(37.5);
    expect(TEACHER_WRITES_SECONDS).toBeGreaterThanOrEqual(12);
    expect(TEACHER_WRITES_SECONDS).toBeLessThanOrEqual(16);
    expect(TEACHER_WARNING_SECONDS).toBe(3.5);
    expect(TEACHER_CYCLE_SECONDS).toBeGreaterThan(TEACHER_WRITES_SECONDS + TEACHER_WARNING_SECONDS);
  });
  it("retains existing catch outcome behavior until the retry UI and simulation are migrated together", () => {
    expect(caughtOutcome(1)).toBe("situps");
    expect(caughtOutcome(2)).toBe("situps");
    expect(caughtOutcome(3)).toBe("motherCall");
    expect(SITUPS_TAPS).toBe(20);
    expect(SITUPS_SECONDS).toBe(15);
  });
  it("gives one, four and six runs for perfect timing", () => {
    expect(classifyTiming(0.5)).toBe("green");
    expect(resolveShot("tap", "green", () => 0.5).runs).toBe(1);
    expect(resolveShot("ground", "green", () => 0.5).runs).toBe(4);
    expect(resolveShot("loft", "green", () => 0.5).runs).toBe(6);
  });
  it("awards all three stars when the match is reached, won and suspicion stays green", () => {
    expect(computeStars("noSuspicion", { reachedMatch: true, wonMatch: true, maxMeter: 25, escapeSeconds: 300, sleeperWoke: false, catches: 0, routeRoof: false })).toEqual([true, true, true]);
  });
});

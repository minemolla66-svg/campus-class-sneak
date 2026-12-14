import { describe, expect, it } from "vitest";

import { AutoQualityMonitor, adjustQuality, qualityForDevice, RENDER_QUALITY } from "./quality";

describe("mobile render quality", () => {
  it("uses a balanced preset for a six-gigabyte-class phone", () => {
    expect(qualityForDevice(4, 8, true)).toBe("medium");
    expect(RENDER_QUALITY.medium.dpr).toBeLessThan(1.2);
    expect(RENDER_QUALITY.medium.environmentResolution).toBe(32);
  });

  it("starts low on limited devices and high on capable desktops", () => {
    expect(qualityForDevice(2, 4, true)).toBe("low");
    expect(qualityForDevice(12, 12, false)).toBe("high");
  });

  it("adapts quality only when frame time crosses a clear threshold", () => {
    expect(adjustQuality("high", 0.04)).toBe("medium");
    expect(adjustQuality("low", 0.018)).toBe("medium");
    expect(adjustQuality("medium", 0.03)).toBe("medium");
  });
});

describe("automatic graphics stability", () => {
  it("counts sustained very slow frames instead of ignoring them", () => {
    const monitor = new AutoQualityMonitor();
    let quality: "low" | "medium" | "high" = "high";
    for (let frame = 0; frame < 25; frame += 1) {
      quality = monitor.sample(quality, 0.25, true);
    }
    expect(quality).toBe("medium");
  });

  it("does not upgrade after only one fast window", () => {
    const monitor = new AutoQualityMonitor();
    for (let frame = 0; frame < 380; frame += 1) {
      expect(monitor.sample("low", 1 / 60, true)).toBe("low");
    }
  });

  it("upgrades after three sustained fast windows", () => {
    const monitor = new AutoQualityMonitor();
    let quality: "low" | "medium" | "high" = "low";
    for (let frame = 0; frame < 1100; frame += 1) {
      quality = monitor.sample(quality, 1 / 60, true);
    }
    expect(quality).toBe("medium");
  });

  it("ignores paused and hidden-tab timing", () => {
    const monitor = new AutoQualityMonitor();
    for (let frame = 0; frame < 100; frame += 1) {
      expect(monitor.sample("high", 0.5, false)).toBe("high");
    }
    expect(monitor.sample("high", 3, true)).toBe("high");
  });

  it("holds the selected preset through a cooldown", () => {
    const monitor = new AutoQualityMonitor();
    let quality: "low" | "medium" | "high" = "high";
    for (let frame = 0; frame < 200; frame += 1) {
      quality = monitor.sample(quality, 0.04, true);
    }
    expect(quality).toBe("medium");
  });
});

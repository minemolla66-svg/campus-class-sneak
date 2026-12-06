import { describe, expect, it } from "vitest";

import { adjustQuality, qualityForDevice, RENDER_QUALITY } from "./quality";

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

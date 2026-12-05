import { describe, expect, it } from "vitest";
import { selectAutoGraphicsProfile } from "./graphics-profile";

describe("automatic graphics profile", () => {
  it("selects a mobile-friendly profile for a six-gigabyte touch phone", () => {
    expect(selectAutoGraphicsProfile({
      deviceMemoryGb: 6,
      hardwareConcurrency: 8,
      touchInput: true,
      pixelRatio: 3,
    })).toEqual({
      dpr: 1,
      shadowMapSize: 512,
      environmentResolution: 32,
      far: 350,
      antialias: false,
    });
  });

  it("caps resolution and shadows when memory is limited without touch input", () => {
    expect(selectAutoGraphicsProfile({
      deviceMemoryGb: 4,
      hardwareConcurrency: 8,
      touchInput: false,
      pixelRatio: 2,
    }).dpr).toBe(1);
  });

  it("keeps higher-quality settings on capable desktop hardware", () => {
    expect(selectAutoGraphicsProfile({
      deviceMemoryGb: 16,
      hardwareConcurrency: 12,
      touchInput: false,
      pixelRatio: 2,
    })).toEqual({
      dpr: 1.5,
      shadowMapSize: 1024,
      environmentResolution: 64,
      far: 500,
      antialias: true,
    });
  });
});

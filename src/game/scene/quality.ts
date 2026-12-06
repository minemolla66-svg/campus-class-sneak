export type QualityTier = "low" | "medium" | "high";

export interface RenderQuality {
  dpr: number;
  shadows: boolean;
  shadowMapSize: number;
  environmentResolution: number;
  fogFar: number;
}

declare global {
  interface Navigator {
    deviceMemory?: number;
  }
}

export const RENDER_QUALITY: Record<QualityTier, RenderQuality> = {
  low: { dpr: 0.85, shadows: false, shadowMapSize: 512, environmentResolution: 16, fogFar: 42 },
  medium: { dpr: 1.05, shadows: true, shadowMapSize: 512, environmentResolution: 32, fogFar: 58 },
  high: { dpr: 1.4, shadows: true, shadowMapSize: 1024, environmentResolution: 64, fogFar: 75 },
};

const QUALITY_ORDER: ReadonlyArray<QualityTier> = ["low", "medium", "high"];

export function qualityForDevice(
  deviceMemory: number | undefined,
  hardwareConcurrency: number,
  mobile: boolean,
): QualityTier {
  if (hardwareConcurrency <= 4 || (deviceMemory !== undefined && deviceMemory <= 2)) {
    return "low";
  }
  if (mobile || hardwareConcurrency <= 8 || (deviceMemory !== undefined && deviceMemory <= 8)) {
    return "medium";
  }
  return "high";
}

export function initialQuality(): QualityTier {
  return qualityForDevice(
    navigator.deviceMemory,
    navigator.hardwareConcurrency || 8,
    window.matchMedia("(pointer: coarse)").matches,
  );
}

export function adjustQuality(current: QualityTier, averageFrameSeconds: number): QualityTier {
  const currentIndex = QUALITY_ORDER.indexOf(current);
  if (averageFrameSeconds > 1 / 28 && currentIndex > 0) {
    return QUALITY_ORDER[currentIndex - 1] ?? current;
  }
  if (averageFrameSeconds < 1 / 48 && currentIndex < QUALITY_ORDER.length - 1) {
    return QUALITY_ORDER[currentIndex + 1] ?? current;
  }
  return current;
}

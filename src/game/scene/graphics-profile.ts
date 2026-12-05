export interface AutoGraphicsProfile {
  dpr: number;
  shadowMapSize: number;
  environmentResolution: number;
  far: number;
  antialias: boolean;
}

function hardwareConstrained(): boolean {
  const memory = typeof navigator !== "undefined" && "deviceMemory" in navigator
    ? Number(navigator.deviceMemory)
    : 6;
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 4 : 4;
  return memory <= 6 || cores <= 4;
}

export function getAutoGraphicsProfile(): AutoGraphicsProfile {
  if (typeof window === "undefined") {
    return { dpr: 1.25, shadowMapSize: 1024, environmentResolution: 64, far: 500, antialias: false };
  }

  const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
  const constrained = coarsePointer || hardwareConstrained();

  if (constrained) {
    return { dpr: 1, shadowMapSize: 512, environmentResolution: 32, far: 350, antialias: false };
  }

  return { dpr: 1.5, shadowMapSize: 1024, environmentResolution: 64, far: 500, antialias: true };
}

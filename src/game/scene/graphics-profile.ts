export interface AutoGraphicsProfile {
  dpr: number;
  shadowMapSize: number;
  environmentResolution: number;
  far: number;
  antialias: boolean;
}

export interface GraphicsCapabilities {
  deviceMemoryGb: number | null;
  hardwareConcurrency: number;
  touchInput: boolean;
  pixelRatio: number;
}

export function selectAutoGraphicsProfile(capabilities: GraphicsCapabilities): AutoGraphicsProfile {
  const constrained = capabilities.touchInput
    || (capabilities.deviceMemoryGb !== null && capabilities.deviceMemoryGb <= 6)
    || capabilities.hardwareConcurrency <= 4;

  if (constrained) {
    return {
      dpr: Math.min(1, capabilities.pixelRatio),
      shadowMapSize: 512,
      environmentResolution: 32,
      far: 350,
      antialias: false,
    };
  }

  return {
    dpr: Math.min(1.5, capabilities.pixelRatio),
    shadowMapSize: 1024,
    environmentResolution: 64,
    far: 500,
    antialias: true,
  };
}

export function getAutoGraphicsProfile(): AutoGraphicsProfile {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      dpr: 1,
      shadowMapSize: 512,
      environmentResolution: 32,
      far: 350,
      antialias: false,
    };
  }

  const deviceMemory = "deviceMemory" in navigator ? Number(navigator.deviceMemory) : null;
  const capabilities: GraphicsCapabilities = {
    deviceMemoryGb: deviceMemory,
    hardwareConcurrency: navigator.hardwareConcurrency ?? 4,
    touchInput: window.matchMedia("(pointer: coarse)").matches,
    pixelRatio: window.devicePixelRatio || 1,
  };

  return selectAutoGraphicsProfile(capabilities);
}

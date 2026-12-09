import type { VehicleKind } from "./types";

export interface VehicleSpec {
  maxSpeed: number;
  acceleration: number;
  coasting: number;
  braking: number;
  steering: number;
  radius: number;
}

export const VEHICLE_SPECS: Record<VehicleKind, VehicleSpec> = {
  bike: { maxSpeed: 7.2, acceleration: 4.5, coasting: 0.8, braking: 9, steering: 1.4, radius: 0.28 },
  rickshaw: { maxSpeed: 5.5, acceleration: 2.5, coasting: 1, braking: 8, steering: 1.1, radius: 0.65 },
  motorcycle: { maxSpeed: 11, acceleration: 5, coasting: 1, braking: 12, steering: 1.3, radius: 0.3 },
  car: { maxSpeed: 13, acceleration: 4, coasting: 1.2, braking: 14, steering: 0.95, radius: 0.8 },
};
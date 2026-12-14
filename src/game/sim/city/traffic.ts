import type { Vec2 } from "../types";

export type TrafficKind = "car" | "cng" | "rickshaw" | "bus";

export interface TrafficVehicle {
  id: number;
  kind: TrafficKind;
  axis: "x" | "z";
  position: Vec2;
  yaw: number;
  direction: 1 | -1;
  speed: number;
  lane: number;
  halted: boolean;
}

export interface TrafficState {
  vehicles: Array<TrafficVehicle>;
  pedestriansMoved: number;
}

export function createTraffic(count = 12): TrafficState {
  const kinds: Array<TrafficKind> = ["car", "cng", "rickshaw", "bus"];
  return {
    pedestriansMoved: 0,
    vehicles: Array.from({ length: count }, (_, index) => {
      const axis: "x" | "z" = index % 2 === 0 ? "x" : "z";
      const direction: 1 | -1 = index % 4 < 2 ? 1 : -1;
      return {
        id: index,
        kind: kinds[index % kinds.length] ?? "car",
        axis,
        position: { x: axis === "x" ? index * 23 % 300 : 30 + (index % 5) * 60, z: axis === "z" ? index * 23 % 300 : 30 + (index % 5) * 60 },
        yaw: axis === "x" ? (direction === 1 ? Math.PI / 2 : -Math.PI / 2) : (direction === 1 ? 0 : Math.PI),
        direction,
        speed: 2.4 + index % 4 * 0.55,
        lane: 30 + (index % 5) * 60,
        halted: false,
      };
    }),
  };
}

export function stepTraffic(state: TrafficState, dt: number): void {
  for (const vehicle of state.vehicles) {
    const distance = vehicle.speed * dt * (vehicle.halted ? 0 : 1);
    if (vehicle.axis === "x") {
      vehicle.position.x = (vehicle.position.x + distance * vehicle.direction + 300) % 300;
      vehicle.yaw = vehicle.direction === 1 ? Math.PI / 2 : -Math.PI / 2;
    } else {
      vehicle.position.z = (vehicle.position.z + distance * vehicle.direction + 300) % 300;
      vehicle.yaw = vehicle.direction === 1 ? 0 : Math.PI;
    }
  }
}

export function collisionWithTraffic(vehicle: TrafficVehicle, player: Vec2, radius = 0.8): boolean {
  return Math.hypot(vehicle.position.x - player.x, vehicle.position.z - player.z) < radius + 0.75;
}

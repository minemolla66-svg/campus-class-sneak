import type { Vec3 } from "./ball";

export interface FootballPlayer {
  id: "player" | "team-a" | "team-b" | "opponent-a" | "opponent-b" | "keeper";
  position: Vec3;
  velocity: Vec3;
  home: Vec3;
  team: "blue" | "red";
}

export function moveToward(position: Vec3, target: Vec3, speed: number, dt: number): Vec3 {
  const dx = target.x - position.x;
  const dz = target.z - position.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 0.01) {
    return { ...position };
  }
  const step = Math.min(distance, speed * dt);
  return { x: position.x + dx / distance * step, y: position.y, z: position.z + dz / distance * step };
}

export function teammateTarget(player: FootballPlayer, ball: Vec3): Vec3 {
  const spread = player.id === "team-a" ? -2.4 : 2.4;
  return { x: ball.x + spread, y: 0, z: ball.z + (player.id === "team-a" ? -1.8 : 1.8) };
}

export function nearestOpenTeammate(source: Vec3, teammates: Array<FootballPlayer>, opponents: Array<FootballPlayer>): FootballPlayer | null {
  let nearest: FootballPlayer | null = null;
  let nearestDistance = Number.POSITIVE_INFINITY;
  for (const teammate of teammates) {
    const distance = Math.hypot(teammate.position.x - source.x, teammate.position.z - source.z);
    const underPressure = opponents.some((opponent) => Math.hypot(opponent.position.x - teammate.position.x, opponent.position.z - teammate.position.z) < 1.2);
    if (!underPressure && distance < nearestDistance) {
      nearest = teammate;
      nearestDistance = distance;
    }
  }
  return nearest;
}

export function goalkeeperTarget(ball: Vec3): Vec3 {
  return { x: Math.max(-2.4, Math.min(2.4, ball.x * 0.35)), y: 0, z: 8.4 };
}

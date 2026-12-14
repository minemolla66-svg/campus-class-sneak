import type { GameInput } from "./input";
import { FootballGame } from "./football";

export interface FootballPlayer {
  id: number;
  team: 0 | 1;
  keeper: boolean;
  x: number;
  z: number;
  yaw: number;
  moving: boolean;
  stamina: number;
}

export const FOOTBALL_HALF_SECONDS = 90;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Small-sided football; the old penalty round remains available as a standalone simulation. */
export class FootballMatch extends FootballGame {
  players: Array<FootballPlayer> = [];
  active = 0;
  owner: number | null = 0;
  opponentGoals = 0;
  ball = { x: 0, y: 0.22, z: -4, vx: 0, vy: 0, vz: 0 };
  power = 0;
  charging = false;
  private restart = 0;
  private pickupDelay = 0;
  private tackleDelay = 0;
  private actionDelay = 0;
  private half = 1;

  constructor() {
    super();
    this.kickoff(0);
    this.result = "৩ বনাম ৩ · পাস, ড্রিবল ও শট";
  }

  override get finished(): boolean {
    return this.clock >= FOOTBALL_HALF_SECONDS * 2;
  }

  get halfNumber(): number {
    return this.half;
  }

  private kickoff(team: 0 | 1): void {
    this.players = [
      { id: 0, team: 0, keeper: false, x: 0, z: -4, yaw: Math.PI, moving: false, stamina: 100 },
      { id: 1, team: 0, keeper: false, x: -4, z: 0, yaw: Math.PI, moving: false, stamina: 100 },
      { id: 2, team: 0, keeper: true, x: 0, z: 6, yaw: Math.PI, moving: false, stamina: 100 },
      { id: 3, team: 1, keeper: false, x: 2, z: -9, yaw: 0, moving: false, stamina: 100 },
      { id: 4, team: 1, keeper: false, x: -4, z: -12, yaw: 0, moving: false, stamina: 100 },
      { id: 5, team: 1, keeper: true, x: 0, z: -16, yaw: 0, moving: false, stamina: 100 },
    ];
    this.active = 0;
    this.owner = team === 0 ? 0 : 3;
    const holder = this.players[this.owner];
    this.ball = { x: holder?.x ?? 0, y: 0.22, z: holder?.z ?? -5, vx: 0, vy: 0, vz: 0 };
    this.shooting = false;
    this.charging = false;
    this.power = 0;
    this.actionDelay = 1;
    this.pickupDelay = 0;
  }

  move(input: GameInput, dt: number): void {
    const player = this.players[this.active];
    if (player === undefined || this.finished || this.restart > 0) {
      return;
    }
    const scale = Math.max(1, Math.hypot(input.right, input.forward));
    const sprint = input.run && player.stamina > 5;
    const speed = sprint ? 5.8 : 3.5;
    const dx = input.right / scale * speed * dt;
    const dz = -input.forward / scale * speed * dt;
    player.x = clamp(player.x + dx, -8.5, 8.5);
    player.z = clamp(player.z + dz, -17.3, 7.3);
    player.moving = Math.abs(dx) + Math.abs(dz) > 0.0001;
    if (player.moving) {
      player.yaw = Math.atan2(dx, dz);
    }
    player.stamina = clamp(player.stamina + (sprint && player.moving ? -14 : 8) * dt, 0, 100);
  }

  pass(through = false): void {
    const player = this.players[this.active];
    if (player === undefined || this.owner !== this.active || this.finished || this.restart > 0) {
      return;
    }
    const teammate = this.players.find((candidate) => candidate.team === 0 && !candidate.keeper && candidate.id !== this.active);
    if (teammate !== undefined) {
      this.kick(teammate.x, teammate.z - (through ? 3 : 0), through ? 12 : 9, 0);
      this.active = teammate.id;
      this.result = through ? "থ্রু পাস!" : "পাস!";
    }
  }

  switchPlayer(): void {
    const candidates = this.players.filter((player) => player.team === 0 && !player.keeper);
    const nearest = candidates.reduce<FootballPlayer | null>((best, player) => {
      if (best === null || Math.hypot(player.x - this.ball.x, player.z - this.ball.z) < Math.hypot(best.x - this.ball.x, best.z - this.ball.z)) {
        return player;
      }
      return best;
    }, null);
    if (nearest !== null) {
      this.active = nearest.id === this.active ? (this.active === 0 ? 1 : 0) : nearest.id;
    }
  }

  tackle(): void {
    const player = this.players[this.active];
    const holder = this.owner === null ? undefined : this.players[this.owner];
    if (player === undefined || holder === undefined || holder.team === 0 || this.tackleDelay > 0 || this.finished || this.restart > 0) {
      return;
    }
    this.tackleDelay = 0.8;
    if (Math.hypot(holder.x - player.x, holder.z - player.z) <= 1.25) {
      this.owner = this.active;
      this.actionDelay = 0.6;
      this.result = "বল কেড়ে নিয়েছ!";
    }
  }

  override shoot(direction: -1 | 0 | 1): void {
    if (this.owner !== this.active || this.finished || this.restart > 0) {
      this.charging = false;
      return;
    }
    this.shots += 1;
    this.kick(direction * 2.1, -19, 14 + this.power * 8, 1.5 + this.power * 3);
    this.charging = false;
    this.power = 0;
    this.result = "শট!";
  }

  private kick(x: number, z: number, speed: number, lift: number): void {
    const holder = this.owner === null ? undefined : this.players[this.owner];
    if (holder !== undefined) {
      this.ball.x = holder.x;
      this.ball.z = holder.z;
    }
    const length = Math.max(0.01, Math.hypot(x - this.ball.x, z - this.ball.z));
    this.ball.vx = (x - this.ball.x) / length * speed;
    this.ball.vz = (z - this.ball.z) / length * speed;
    this.ball.vy = lift;
    this.owner = null;
    this.pickupDelay = 0.3;
    this.shooting = true;
  }

  override step(dt: number): void {
    if (this.finished || !Number.isFinite(dt) || dt <= 0) {
      return;
    }
    const delta = Math.min(dt, 0.05);
    this.clock = Math.min(FOOTBALL_HALF_SECONDS * 2, this.clock + delta);
    if (this.finished) {
      this.result = this.goals > this.opponentGoals ? "ম্যাচ জিতেছ!" : this.goals === this.opponentGoals ? "ম্যাচ ড্র!" : "প্রতিপক্ষ জিতেছে";
      this.charging = false;
      return;
    }
    if (this.clock >= FOOTBALL_HALF_SECONDS && this.half === 1) {
      this.half = 2;
      this.kickoff(1);
      this.result = "দ্বিতীয়ার্ধ";
    }
    if (this.restart > 0) {
      this.restart = Math.max(0, this.restart - delta);
      return;
    }
    this.pickupDelay = Math.max(0, this.pickupDelay - delta);
    this.tackleDelay = Math.max(0, this.tackleDelay - delta);
    this.actionDelay = Math.max(0, this.actionDelay - delta);
    if (this.charging && this.owner === this.active) {
      this.power = Math.min(1, this.power + delta / 1.1);
    }
    this.stepPlayers(delta);
    const holder = this.owner === null ? undefined : this.players[this.owner];
    if (holder !== undefined) {
      this.ball.x = holder.x + Math.sin(holder.yaw) * 0.45;
      this.ball.z = holder.z + Math.cos(holder.yaw) * 0.45;
      this.ball.y = 0.22;
      this.shooting = false;
    } else {
      this.stepBall(delta);
    }
  }

  private stepPlayers(dt: number): void {
    const holder = this.owner === null ? undefined : this.players[this.owner];
    const chaser = this.players.filter((player) => player.team === 1 && !player.keeper).reduce<FootballPlayer | null>((best, player) => {
      if (best === null || Math.hypot(player.x - this.ball.x, player.z - this.ball.z) < Math.hypot(best.x - this.ball.x, best.z - this.ball.z)) {
        return player;
      }
      return best;
    }, null);
    for (const player of this.players) {
      if (player.id === this.active) {
        continue;
      }
      let x = player.x;
      let z = player.z;
      if (player.keeper) {
        x = clamp(this.ball.x * 0.7, -2.5, 2.5);
        z = player.team === 0 ? 6.3 : -16.3;
      } else if (player.team === 1 && (player.id === chaser?.id || player.id === this.owner)) {
        x = holder?.team === 1 ? 0 : this.ball.x;
        z = holder?.team === 1 ? 7 : this.ball.z;
      } else if (player.team === 0 && holder?.team === 0) {
        x = holder.x > 0 ? -4 : 4;
        z = clamp(holder.z - 3, -15, 5);
      } else {
        x = player.team === 1 ? -4 : this.ball.x;
        z = player.team === 1 ? this.ball.z - 3 : this.ball.z;
      }
      const length = Math.hypot(x - player.x, z - player.z);
      const distance = Math.min(length, (player.keeper ? 4 : 2.7) * dt);
      player.moving = distance > 0.001;
      if (length > 0.001) {
        player.yaw = Math.atan2(x - player.x, z - player.z);
        player.x += (x - player.x) / length * distance;
        player.z = clamp(player.z + (z - player.z) / length * distance, -17, 7);
      }
      if (player.team === 1 && holder?.team === 0 && !player.keeper && this.actionDelay === 0 && Math.hypot(player.x - holder.x, player.z - holder.z) < 0.75) {
        this.owner = player.id;
        this.actionDelay = 1;
        this.result = "প্রতিপক্ষের বল · ট্যাকল করো";
      }
      if (player.team === 1 && this.owner === player.id && player.z > 0 && this.actionDelay === 0) {
        this.kick(Math.sin(this.clock) * 2, 9, 13, 2);
        this.actionDelay = 1;
        this.result = "প্রতিপক্ষের শট!";
      }
      if (player.keeper && this.owner === player.id && this.actionDelay === 0) {
        this.kick(0, -5, 10, 1);
        this.actionDelay = 1;
      }
    }
  }

  private stepBall(dt: number): void {
    this.ball.x += this.ball.vx * dt;
    this.ball.z += this.ball.vz * dt;
    this.ball.y += this.ball.vy * dt;
    this.ball.vy -= 12 * dt;
    if (this.ball.y < 0.22) {
      this.ball.y = 0.22;
      this.ball.vy = Math.abs(this.ball.vy) > 1 ? Math.abs(this.ball.vy) * 0.4 : 0;
    }
    const drag = Math.exp(-0.45 * dt);
    this.ball.vx *= drag;
    this.ball.vz *= drag;
    if (Math.abs(this.ball.x) > 8.8) {
      this.ball.x = clamp(this.ball.x, -8.8, 8.8);
      this.ball.vx *= -0.65;
    }
    if (this.ball.z < -18 || this.ball.z > 8) {
      if (Math.abs(this.ball.x) < 2.9 && this.ball.y < 2.4) {
        const scorer = this.ball.z < -18 ? 0 : 1;
        if (scorer === 0) {
          this.goals += 1;
        } else {
          this.opponentGoals += 1;
        }
        this.kickoff(scorer === 0 ? 1 : 0);
        this.restart = 2;
        this.result = scorer === 0 ? "গোল!" : "প্রতিপক্ষের গোল!";
        return;
      }
      this.ball.z = clamp(this.ball.z, -18, 8);
      this.ball.vz *= -0.65;
    }
    if (this.pickupDelay === 0 && this.ball.y < 1.1) {
      const receiver = this.players.find((player) => Math.hypot(player.x - this.ball.x, player.z - this.ball.z) < (player.keeper ? 1 : 0.6));
      if (receiver !== undefined) {
        this.owner = receiver.id;
        this.actionDelay = 0.6;
        if (receiver.team === 0 && !receiver.keeper) {
          this.active = receiver.id;
        }
        this.result = receiver.keeper ? "গোলকিপার ঠেকিয়েছে!" : "বল পেয়েছে";
      }
    }
  }
}
import { FootballBall } from "./ball";
import { goalkeeperTarget, moveToward, nearestOpenTeammate, teammateTarget } from "./ai";
import type { FootballPlayer } from "./ai";

export type FootballMode = "kickoff" | "playing" | "goal" | "finished";

export interface FootballMatchState {
  mode: FootballMode;
  seconds: number;
  blueScore: number;
  redScore: number;
  charge: number;
  charging: boolean;
  possession: "blue" | "red";
  result: string;
}

export class FootballMatch {
  ball = new FootballBall();
  state: FootballMatchState = {
    mode: "kickoff",
    seconds: 180,
    blueScore: 0,
    redScore: 0,
    charge: 0,
    charging: false,
    possession: "blue",
    result: "Kickoff",
  };
  player: FootballPlayer = { id: "player", position: { x: 0, y: 0, z: -3 }, velocity: { x: 0, y: 0, z: 0 }, home: { x: 0, y: 0, z: -3 }, team: "blue" };
  teammates: Array<FootballPlayer> = [
    { id: "team-a", position: { x: -2.5, y: 0, z: -1 }, velocity: { x: 0, y: 0, z: 0 }, home: { x: -2.5, y: 0, z: -1 }, team: "blue" },
    { id: "team-b", position: { x: 2.5, y: 0, z: -1 }, velocity: { x: 0, y: 0, z: 0 }, home: { x: 2.5, y: 0, z: -1 }, team: "blue" },
  ];
  opponents: Array<FootballPlayer> = [
    { id: "opponent-a", position: { x: -2.2, y: 0, z: 3 }, velocity: { x: 0, y: 0, z: 0 }, home: { x: -2.2, y: 0, z: 3 }, team: "red" },
    { id: "opponent-b", position: { x: 2.2, y: 0, z: 3 }, velocity: { x: 0, y: 0, z: 0 }, home: { x: 2.2, y: 0, z: 3 }, team: "red" },
  ];
  goalkeeper: FootballPlayer = { id: "keeper", position: { x: 0, y: 0, z: 8.4 }, velocity: { x: 0, y: 0, z: 0 }, home: { x: 0, y: 0, z: 8.4 }, team: "red" };

  start(): void {
    this.state.mode = "playing";
    this.state.result = "Match live";
  }

  beginCharge(): void {
    if (this.state.mode === "playing") {
      this.state.charging = true;
      this.state.charge = 0;
    }
  }

  shoot(timing = 0.5): void {
    if (this.state.mode !== "playing") {
      return;
    }
    const power = this.state.charge;
    const accuracy = Math.abs(timing - 0.5) < 0.08 ? 0.72 : timing < 0.25 || timing > 0.75 ? -0.28 : 0.18;
    const direction = { x: accuracy * 0.55, z: 1 };
    this.ball.kick(direction, power);
    this.state.charging = false;
    this.state.possession = "red";
    this.state.result = accuracy > 0.5 ? "Top-corner shot" : "Shot";
  }

  pass(): void {
    const target = nearestOpenTeammate(this.player.position, this.teammates, this.opponents);
    if (target === null) {
      this.state.result = "No safe passing lane";
      return;
    }
    const dx = target.position.x - this.ball.position.x;
    const dz = target.position.z - this.ball.position.z;
    const distance = Math.max(0.1, Math.hypot(dx, dz));
    this.ball.velocity = { x: dx / distance * 10, y: 1.2, z: dz / distance * 10 };
    this.state.possession = "blue";
    this.state.result = "Pass";
  }

  tackle(): void {
    let closeOpponent: FootballPlayer | null = null;
    let closeDistance = 1.2;
    for (const opponent of this.opponents) {
      const distance = Math.hypot(opponent.position.x - this.player.position.x, opponent.position.z - this.player.position.z);
      if (distance < closeDistance) {
        closeOpponent = opponent;
        closeDistance = distance;
      }
    }
    if (closeOpponent !== null) {
      this.state.possession = "blue";
      this.state.result = "Clean tackle";
    } else {
      this.state.result = "Missed tackle";
    }
  }

  step(dt: number): void {
    if (this.state.mode === "finished") {
      return;
    }
    if (this.state.charging) {
      this.state.charge = Math.min(100, this.state.charge + dt * 45);
    }
    if (this.state.mode === "goal") {
      this.state.seconds = Math.max(0, this.state.seconds - dt);
      return;
    }
    this.state.seconds = Math.max(0, this.state.seconds - dt);
    if (this.state.seconds <= 0) {
      this.state.mode = "finished";
      this.state.result = "Full time";
      return;
    }
    this.ball.step(dt);
    if (this.state.possession === "blue") {
      this.ball.tether(this.player.position);
    }
    for (const teammate of this.teammates) {
      teammate.position = moveToward(teammate.position, teammateTarget(teammate, this.ball.position), 2.2, dt);
    }
    for (const opponent of this.opponents) {
      const target = { x: this.ball.position.x, y: 0, z: this.ball.position.z };
      opponent.position = moveToward(opponent.position, target, 2.6, dt);
    }
    this.goalkeeper.position = moveToward(this.goalkeeper.position, goalkeeperTarget(this.ball.position), 3.4, dt);
    if (this.ball.position.z > 8.8 && this.ball.position.y < 2.8 && Math.abs(this.ball.position.x) < 3.2) {
      this.state.blueScore += 1;
      this.state.mode = "goal";
      this.state.result = "Goal!";
    } else if (this.ball.position.z < -9 || this.ball.position.z > 9) {
      this.state.possession = "blue";
      this.resetPositions();
    }
  }

  resetPositions(): void {
    this.player.position = { ...this.player.home };
    this.ball.position = { x: 0, y: 0.22, z: -3 };
    this.ball.velocity = { x: 0, y: 0, z: 0 };
  }
}

import { describe, expect, it } from "vitest";
import { FootballBall } from "./ball";
import { FootballMatch } from "./match";
import { nearestOpenTeammate } from "./ai";

describe("3v3 football match", () => {
  it("applies gravity, restitution, and friction to the ball", () => {
    const ball = new FootballBall();
    ball.position = { x: 0, y: 0.22, z: 0 };
    ball.velocity = { x: 4, y: -4, z: 0 };
    ball.step(0.1);
    expect(ball.position.y).toBeGreaterThanOrEqual(0.22);
    expect(ball.velocity.y).toBeGreaterThan(0);
  });

  it("charges a shot and awards goals after entering the goal", () => {
    const match = new FootballMatch();
    match.start();
    match.beginCharge();
    match.step(0.5);
    match.shoot(0.5);
    expect(match.state.charging).toBe(false);
    match.state.possession = "red";
    match.ball.position = { x: 1, y: 1, z: 8.9 };
    match.ball.velocity = { x: 0, y: 0, z: 0 };
    match.step(0.1);
    expect(match.state.blueScore).toBe(1);
  });

  it("passes to an open teammate instead of an under-pressure teammate", () => {
    const match = new FootballMatch();
    const teamA = match.teammates[0];
    const teamB = match.teammates[1];
    const opponentA = match.opponents[0];
    if (teamA !== undefined && teamB !== undefined && opponentA !== undefined) {
      teamA.position = { x: 0, y: 0, z: -2 };
      opponentA.position = { x: 0.5, y: 0, z: -1.8 };
      teamB.position = { x: 3, y: 0, z: -2 };
    }
    const target = nearestOpenTeammate(match.player.position, match.teammates, match.opponents);
    expect(target?.id).toBe("team-b");
  });
});

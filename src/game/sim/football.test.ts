import { describe, expect, it } from "vitest";
import { FootballGame, FOOTBALL_SHOTS } from "./football";
import { FootballMatch } from "./football-match";
import { BunkGame } from "./game";

describe("field football", () => {
  it("moves the selected player and passes to a teammate", () => {
    const match = new FootballMatch();
    const originalX = match.players[0]?.x ?? 0;
    match.move({ forward: 0, right: 1, run: false }, 0.5);
    expect(match.players[0]?.x).toBeGreaterThan(originalX);
    match.pass();
    expect(match.owner).toBeNull();
    expect(match.active).toBe(1);
  });
  it("scores from inside the goal and gives the opponent the restart", () => {
    const match = new FootballMatch();
    match.owner = null;
    match.ball = { x: 0, y: 0.22, z: -17.8, vx: 0, vy: 0, vz: -10 };
    match.step(0.05);
    expect(match.goals).toBe(1);
    expect(match.owner).toBe(3);
  });
  it("switches sides at halftime and completes after two 90-second halves", () => {
    const match = new FootballMatch();
    for (let frame = 0; frame < 1802; frame += 1) {
      match.step(0.05);
    }
    expect(match.halfNumber).toBe(2);
    expect(match.owner).toBe(3);
    for (let frame = 0; frame < 1802; frame += 1) {
      match.step(0.05);
    }
    expect(match.finished).toBe(true);
  });
  it("scores a well-timed shot away from the goalkeeper after arrival", () => {
    const football = new FootballGame();
    football.marker = 0.5;
    football.keeper = -2;
    football.shoot(1);
    expect(football.goals).toBe(0);
    football.step(0.9);
    expect(football.goals).toBe(1);
    expect(football.shotX).toBe(2.1);
  });
  it("saves a shot aimed at the goalkeeper", () => {
    const football = new FootballGame();
    football.marker = 0.5;
    football.keeper = 0;
    football.shoot(0);
    football.step(0.9);
    expect(football.goals).toBe(0);
  });
  it("limits a round to five shots and prevents shots during flight", () => {
    const football = new FootballGame();
    for (let shot = 0; shot < FOOTBALL_SHOTS; shot += 1) {
      football.shoot(1);
      football.shoot(-1);
      expect(football.shots).toBe(shot + 1);
      football.step(0.9);
    }
    expect(football.finished).toBe(true);
    football.shoot(0);
    expect(football.shots).toBe(5);
  });
  it("starts through the field interaction and returns to free roam", () => {
    const game = new BunkGame();
    game.loadLevel(6);
    game.mode = "play";
    game.player().pos = { x: 30, z: 30 };
    game.interact();
    expect(game.mode).toBe("football");
    game.paused = true;
    game.shootFootball(1);
    expect(game.football.shots).toBe(0);
    game.paused = false;
    game.shootFootball(1);
    expect(game.football.shots).toBe(1);
    game.leaveFootball();
    expect(game.mode).toBe("play");
    expect(game.phase).toBe("escape");
  });
  it("plays two six-ball innings in the city cricket ground", () => {
    const game = new BunkGame();
    game.loadLevel(6);
    game.startMatch();
    game.rng = () => 0;
    for (let ball = 0; ball < 6; ball += 1) {
      game.cricket.marker = 0.5;
      game.cricket.cooldown = 0;
      game.playShot("loft");
    }
    expect(game.cricket.innings).toBe(2);
    expect(game.cricket.bowling).toBe(true);
    expect(game.cricket.target).toBe(37);
    for (let ball = 0; ball < 6; ball += 1) {
      game.cricket.marker = 0.5;
      game.cricket.cooldown = 0;
      game.playShot("tap");
    }
    expect(game.cricket.finished).toBe(true);
    expect(game.cricket.won).toBe(true);
  });
});
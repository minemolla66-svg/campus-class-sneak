import { describe, expect, it } from "vitest";
import { FootballGame, FOOTBALL_SHOTS } from "./football";
import { BunkGame } from "./game";

describe("field football", () => {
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
});
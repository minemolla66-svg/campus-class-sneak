import { describe, expect, it } from "vitest";
import { BunkGame } from "./game";
import { FIRST_LEVELS } from "./levels/first-chapter";

describe("playable story", () => {
  it("tells the player to take the bag first at a locked door", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.player().pos = { x: 13, z: 4.05 };
    game.interact();
    expect(game.message).toBe("আগে বেঞ্চের পাশ থেকে ব্যাগটি নাও!");
    expect(FIRST_LEVELS.length).toBe(5);
  });
  it("does not move while paused or during planning", () => {
    const game = new BunkGame();
    const initial = { ...game.player().pos };
    game.step({ forward: 1, right: 0, run: true }, 0.05);
    expect(game.player().pos).toEqual(initial);
    game.mode = "play";
    game.paused = true;
    game.step({ forward: 1, right: 0, run: true }, 0.05);
    expect(game.player().pos).toEqual(initial);
  });
  it("collects a bag and needs an excuse to open the classroom door", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.player().pos = { x: 6.5, z: 1.2 };
    game.interact();
    expect(game.inventory.has("bag")).toBe(true);
    game.player().pos = { x: 13, z: 4.05 };
    game.interact();
    expect(game.mode).toBe("excuse");
    expect(game.flags.has("door_open")).toBe(false);
    game.chooseExcuse("bathroom");
    expect(game.flags.has("door_open")).toBe(true);
  });
  it("restores the checkpoint after twenty punishment taps", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.makeCheckpoint("ক্লাসরুম");
    game.player().pos = { x: 10, z: 9 };
    game.capture();
    for (let tap = 0; tap < 19; tap += 1) {
      game.tapPunishment();
    }
    expect(game.mode).toBe("punishment");
    game.tapPunishment();
    expect(game.mode).toBe("play");
    expect(game.player().pos).toEqual({ x: 5, z: 1.3 });
  });
  it("wins the six-ball twelve-run match with two perfect sixes", () => {
    const game = new BunkGame();
    game.startMatch();
    for (let ball = 0; ball < 2; ball += 1) {
      game.cricket.marker = 0.5;
      game.cricket.cooldown = 0;
      game.playShot("loft");
    }
    expect(game.cricket.runs).toBe(12);
    expect(game.cricket.won).toBe(true);
    game.returnToClass();
    expect(game.phase).toBe("return");
    expect(game.level.returnTime).toBe(60);
  });
  it("adds the one-hundred coin reward only once and unlocks level two", () => {
    const game = new BunkGame();
    game.phase = "return";
    game.stats.reachedMatch = true;
    game.stats.wonMatch = true;
    game.complete();
    expect(game.save.coins).toBe(100);
    expect(game.save.unlocked).toBe(2);
    game.complete();
    expect(game.save.coins).toBe(100);
  });
  it("fails to return when the sixty-second bell rings", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.phase = "return";
    game.returnClock = 59.98;
    game.step({ forward: 0, right: 0, run: false }, 0.05);
    expect(game.mode).toBe("failed");
  });
  it("requires leaving school before the match interaction appears", () => {
    const game = new BunkGame();
    game.player().pos = { x: 11, z: 14.2 };
    expect(game.nearest()).toBeNull();
    game.flags.add("wall_crossed");
    expect(game.nearest()?.id).toBe("match");
  });
  it("ends level four if the headmaster reaches one-hundred suspicion", () => {
    const game = new BunkGame();
    game.loadLevel(4);
    game.mode = "play";
    const boss = game.guards.find((guard) => guard.def.boss === true);
    if (boss === undefined) {
      throw new Error("Missing headmaster");
    }
    game.player().pos = { x: boss.pos.x, z: boss.pos.z + 0.2 };
    boss.yaw = 0;
    boss.meter = 99;
    game.stepGuard(boss, false, 0.05);
    expect(game.mode).toBe("failed");
  });
});
import { beforeEach, describe, expect, it } from "vitest";
import { loadProgress, saveProgress } from "./local-progress";
import { BunkGame } from "./sim/game";

describe("saved campaign continuation", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("continues at level two after completing level one", () => {
    const game = new BunkGame();
    game.phase = "return";
    game.complete();
    expect(saveProgress(game.save)).toBe(true);
    const returningGame = new BunkGame();
    returningGame.save = loadProgress();
    returningGame.loadLevel(returningGame.save.unlocked);
    expect(returningGame.level.num).toBe(2);
    expect(returningGame.save.stars["1"]).toBeDefined();
  });

  it("starts new players at level one and rejects damaged saves", () => {
    expect(loadProgress().unlocked).toBe(1);
    localStorage.setItem("class-bunk-progress-v1", '{"unlocked":99}');
    expect(loadProgress().unlocked).toBe(1);
  });
});
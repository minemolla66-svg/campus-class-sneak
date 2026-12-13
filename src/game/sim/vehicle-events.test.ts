import { afterEach, describe, expect, it, vi } from "vitest";
import { BunkGame } from "./game";
import { CITY_PROTOTYPE } from "./levels/city-prototype";

afterEach(() => {
  delete window["__lovableEvents"];
});

describe.each(["bike", "rickshaw", "motorcycle", "car"])("%s analytics", (vehicleType) => {
  it("counts boarding, exiting and reboarding with the vehicle type", () => {
    const track = vi.fn();
    window["__lovableEvents"] = { track };
    const game = new BunkGame();
    game.loadLevel(CITY_PROTOTYPE.num);
    game.mode = "play";
    const item = game.level.interactables.find((entry) => entry.vehicle === vehicleType);
    if (item === undefined) {
      throw new Error("Missing city vehicle");
    }
    game.player().pos = { ...item.at };
    game.interact();
    game.toggleVehicle();
    game.toggleVehicle();
    expect(track.mock.calls).toEqual([
      ["project.vehicle_boarded", { vehicle_type: vehicleType }],
      ["project.vehicle_exited", { vehicle_type: vehicleType }],
      ["project.vehicle_boarded", { vehicle_type: vehicleType }],
    ]);
  });

  it("counts one braking event per hold, including reverse-input braking", () => {
    const track = vi.fn();
    window["__lovableEvents"] = { track };
    const game = new BunkGame();
    game.loadLevel(CITY_PROTOTYPE.num);
    game.mode = "play";
    const item = game.level.interactables.find((entry) => entry.vehicle === vehicleType);
    if (item === undefined) {
      throw new Error("Missing city vehicle");
    }
    game.player().pos = { ...item.at };
    game.interact();
    track.mockClear();
    game.step({ forward: 0, right: 0, run: false, brake: true }, 0.1);
    game.step({ forward: 0, right: 0, run: false, brake: true }, 0.1);
    expect(track).toHaveBeenCalledTimes(1);
    game.step({ forward: 0, right: 0, run: false }, 0.1);
    game.step({ forward: -1, right: 0, run: false }, 0.1);
    expect(track.mock.calls).toEqual([
      ["project.vehicle_braked", { vehicle_type: vehicleType }],
      ["project.vehicle_braked", { vehicle_type: vehicleType }],
    ]);
  });

  it("counts successful bell or horn use but not paused actions", () => {
    const track = vi.fn();
    window["__lovableEvents"] = { track };
    const game = new BunkGame();
    game.loadLevel(CITY_PROTOTYPE.num);
    game.mode = "play";
    const item = game.level.interactables.find((entry) => entry.vehicle === vehicleType);
    if (item === undefined) {
      throw new Error("Missing city vehicle");
    }
    game.player().pos = { ...item.at };
    game.interact();
    track.mockClear();
    game.ringBell();
    game.paused = true;
    game.ringBell();
    game.toggleVehicle();
    game.step({ forward: 0, right: 0, run: false, brake: true }, 0.1);
    expect(track.mock.calls).toEqual([
      ["project.vehicle_bell_horn_rung", { vehicle_type: vehicleType }],
    ]);
  });
});

it("ignores unavailable actions and works without the injected analytics global", () => {
  const track = vi.fn();
  window["__lovableEvents"] = { track };
  const game = new BunkGame();
  game.toggleVehicle();
  game.ringBell();
  game.mode = "play";
  game.toggleVehicle();
  game.ringBell();
  game.step({ forward: 0, right: 0, run: false, brake: true }, 0.1);
  expect(track).not.toHaveBeenCalled();
  delete window["__lovableEvents"];
  game.loadLevel(CITY_PROTOTYPE.num);
  game.mode = "play";
  game.player().pos = { x: 153, z: 146 };
  expect(() => {
    game.interact();
    game.ringBell();
    game.step({ forward: 0, right: 0, run: false, brake: true }, 0.1);
    game.toggleVehicle();
  }).not.toThrow();
});
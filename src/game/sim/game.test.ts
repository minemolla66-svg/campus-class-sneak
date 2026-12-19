import { campusPosition } from "./levels/campus";
import { describe, expect, it } from "vitest";
import { BunkGame } from "./game";
import { FIRST_LEVELS } from "./levels/first-chapter";
import { CITY_BUILDINGS, CITY_PROTOTYPE } from "./levels/city-prototype";

describe("playable story", () => {
  it("lets the bench button sit even when the bag is nearer", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.seated = false;
    game.player().pos = campusPosition({ x: 5.55, z: 3.1 });
    expect(game.nearest()?.seat).not.toBe(true);
    expect(game.nearest(true)?.seat).toBe(true);
    game.interact(true);
    expect(game.seated).toBe(true);
    expect(game.inventory.has("bag")).toBe(false);
    game.interact(true);
    expect(game.seated).toBe(false);
  });
  it("does not sit remotely or while paused", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.seated = false;
    game.paused = true;
    game.interact(true);
    expect(game.seated).toBe(false);
    game.paused = false;
    game.player().pos = { x: 70, z: 40 };
    expect(game.nearest(true)).toBeNull();
    game.interact(true);
    expect(game.seated).toBe(false);
  });
  it("lets joystick input move Rafi out of the starting bench without overlapping a bench", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.cameraYaw = 0;
    const start = { ...game.player().pos };
    for (let frame = 0; frame < 30; frame += 1) {
      game.step({ forward: 0, right: 0.7, run: false }, 1 / 60);
    }
    expect(game.seated).toBe(false);
    expect(game.player().pos.x).toBeGreaterThan(start.x + 0.2);
    expect(game.player().pos.z).toBeCloseTo(start.z);
    expect(game.stats.catches).toBe(0);
  });
  it("starts Rafi seated and gives each level a distinct map footprint", () => {
    const game = new BunkGame();
    const mapFootprints = new Set(FIRST_LEVELS.map((level) => `${level.width}x${level.height}:${level.zones.map((zone) => zone.kind).join(",")}`));
    expect(game.seated).toBe(true);
    expect(game.player().pos).toEqual(campusPosition({ x: 5, z: 3.1 }));
    expect(game.teacherPenalty).toBe(0);
    expect(mapFootprints.size).toBe(FIRST_LEVELS.length);
    expect(FIRST_LEVELS[2]?.guards.some((guard) => guard.kind === "cctv")).toBe(true);
    expect(FIRST_LEVELS[4]?.width).toBeGreaterThan(FIRST_LEVELS[0]?.width ?? 0);
  });
  it("keeps the compact city sandbox separate from campaign progression", () => {
    const game = new BunkGame();
    game.loadLevel(CITY_PROTOTYPE.num);
    expect(FIRST_LEVELS).toHaveLength(5);
    expect(game.level.title).toBe(CITY_PROTOTYPE.title);
    expect(CITY_BUILDINGS.filter((building) => building.kind === "home")).toHaveLength(4);
    expect(game.level.zones.some((zone) => zone.kind === "field")).toBe(true);
    expect(game.guards).toHaveLength(2);
    expect(game.level.interactables.some((item) => item.id === "city_bike")).toBe(true);
  });
  it("sets the final derby as a six-ball ten-run challenge", () => {
    const game = new BunkGame();
    game.loadLevel(5);
    expect(game.level.title).toBe("মহা ফাইনাল: পাড়া বনাম স্কুল");
    expect(game.level.match.target).toBe(10);
    expect(game.level.match.balls).toBe(6);
  });
  it("requires a key to unlock the level four main gate", () => {
    const game = new BunkGame();
    game.loadLevel(4);
    game.mode = "play";
    game.player().pos = campusPosition({ x: 22, z: 10.5 });
    game.interact();
    expect(game.message).toBe("আগে গেটের চাবি জোগাড় করো!");
    game.inventory.add("key");
    expect(game.nearest()?.id).toBe("main_gate_unlock");
  });
  it("adds the requested level-specific campus escape routes", () => {
    expect(FIRST_LEVELS[1]?.interactables.some((item) => item.id === "lab_window")).toBe(true);
    expect(FIRST_LEVELS[2]?.interactables.some((item) => item.id === "library_stairs")).toBe(true);
    expect(FIRST_LEVELS[3]?.interactables.some((item) => item.id === "broken_wall")).toBe(true);
    expect(FIRST_LEVELS[4]?.interactables.some((item) => item.id === "tea_for_keeper")).toBe(true);
  });
  it("collects pocket money and restores stamina by buying a snack", () => {
    const game = new BunkGame();
    game.loadLevel(6);
    game.mode = "play";
    game.player().pos = { x: 148, z: 150 };
    game.interact();
    expect(game.save.coins).toBe(20);
    game.player().pos = { x: 148, z: 270 };
    game.stamina = 40;
    game.interact();
    expect(game.save.coins).toBe(10);
    expect(game.stamina).toBe(70);
  });
  it("starts and completes a friend side mission with a coin reward", () => {
    const game = new BunkGame();
    game.loadLevel(6);
    game.mode = "play";
    game.player().pos = { x: 147, z: 146 };
    game.interact();
    expect(game.vehicle).toBe("bike");
    game.player().pos = { x: 151, z: 151 };
    game.interact();
    expect(game.activeMission).toBe("bike_delivery");
    game.chooseDialog(null);
    game.player().pos = { x: 150, z: 102 };
    game.interact();
    expect(game.activeMission).toBeNull();
    expect(game.completedMissions.has("bike_delivery")).toBe(true);
    expect(game.save.coins).toBe(35);
  });
  it("requires the wall crossing before paying out the ball-rescue mission", () => {
    const game = new BunkGame();
    game.loadLevel(6);
    game.mode = "play";
    game.player().pos = { x: 153, z: 150 };
    game.interact();
    game.chooseDialog(null);
    game.player().pos = { x: 150, z: 112 };
    expect(game.nearest()?.id).not.toBe("ball_pickup");
    game.player().pos = { x: 150, z: 108 };
    game.interact();
    expect(game.flags.has("ball_wall_crossed")).toBe(true);
    game.player().pos = { x: 150, z: 112 };
    game.interact();
    expect(game.completedMissions.has("ball_rescue")).toBe(true);
    expect(game.save.coins).toBe(25);
  });
  it("lets a tea bribe distract the level-five gatekeeper and open the gate", () => {
    const game = new BunkGame();
    game.loadLevel(5);
    game.mode = "play";
    game.inventory.add("tea");
    game.player().pos = campusPosition({ x: 22, z: 10.5 });
    game.interact();
    expect(game.flags.has("final_gate_open")).toBe(true);
    expect(game.flags.has("wall_crossed")).toBe(true);
    expect(game.inventory.has("tea")).toBe(false);
  });
  it("raises wanted in the market and lets the tea bench hide clear it", () => {
    const game = new BunkGame();
    game.loadLevel(6);
    game.mode = "play";
    game.player().pos = { x: 90, z: 30 };
    game.step({ forward: 0, right: 0, run: false }, 1);
    expect(game.wanted).toBeGreaterThan(0);
    game.player().pos = { x: 150, z: 272 };
    game.interact();
    expect(game.seated).toBe(true);
    game.step({ forward: 0, right: 0, run: false }, 1);
    expect(game.wanted).toBe(0);
  });
  it("uses stamina for sprinting and broadcasts a bell for nearby pedestrians", () => {
    const game = new BunkGame();
    game.loadLevel(6);
    game.mode = "play";
    game.player().pos = { x: 90, z: 30 };
    game.step({ forward: 0, right: 0, run: true }, 1);
    expect(game.stamina).toBeLessThan(100);
    game.vehicle = "bike";
    game.ringBell();
    expect(game.bellAt).toEqual({ x: 90, z: 30 });
    expect(game.bellUntil).toBeGreaterThan(game.clock);
  });
  it("runs carrom, completes a bicycle time trial, and pays for the ferry", () => {
    const game = new BunkGame();
    game.loadLevel(6);
    game.mode = "play";
    game.rng = () => 0;
    game.player().pos = { x: 150, z: 274 };
    game.interact();
    expect(game.mode).toBe("carrom");
    game.strikeCarrom(0);
    game.strikeCarrom(0);
    game.strikeCarrom(0);
    expect(game.carrom.score).toBe(3);
    expect(game.save.coins).toBe(10);
    game.leaveCarrom();
    game.player().pos = { x: 148, z: 148 };
    game.interact();
    expect(game.raceActive).toBe(true);
    game.player().pos = { x: 150, z: 120 };
    game.step({ forward: 0, right: 0, run: false }, 0.1);
    game.player().pos = { x: 150, z: 75 };
    game.step({ forward: 0, right: 0, run: false }, 0.1);
    game.player().pos = { x: 150, z: 34 };
    game.step({ forward: 0, right: 0, run: false }, 0.1);
    expect(game.raceActive).toBe(false);
    game.player().pos = { x: 150, z: 34 };
    game.interact();
    expect(game.mode).toBe("ferry");
    const coinsBeforeFerry = game.save.coins;
    game.crossFerry();
    expect(game.player().pos.z).toBe(5);
    expect(game.save.coins).toBe(coinsBeforeFerry - 5);
  });
  it("lets Rafi leave the bench while the teacher is writing, but not while turning", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.clock = 9;
    game.step({ forward: 1, right: 0, run: false }, 0.05);
    expect(game.teacherWarning).toBe(false);
    expect(game.seated).toBe(false);
    expect(game.mode).toBe("play");
    game.seated = true;
    game.clock = 15;
    game.step({ forward: 1, right: 0, run: false }, 0.05);
    expect(game.teacherWarning).toBe(true);
    expect(game.seated).toBe(true);
  });
  it("warns for 3.5 seconds and catches a standing student during class watching", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.seated = false;
    game.clock = 15;
    game.step({ forward: 0, right: 0, run: false }, 0.05);
    expect(game.teacherWarning).toBe(true);
    expect(game.teacherWatching).toBe(false);
    game.clock = 18;
    game.step({ forward: 0, right: 0, run: false }, 0.05);
    expect(game.teacherWatching).toBe(true);
    expect(game.teacherPenalty).toBeCloseTo(1.875);
    expect(game.mode).toBe("play");
    game.teacherPenalty = 99.5;
    game.step({ forward: 0, right: 0, run: false }, 0.05);
    expect(game.stats.catches).toBe(1);
    expect(game.mode).toBe("play");
  });
  it("keeps suspicion at zero while Rafi is seated and toggles the bench action", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.clock = 18;
    game.step({ forward: 0, right: 0, run: false }, 0.05);
    expect(game.teacherWatching).toBe(true);
    expect(game.seated).toBe(true);
    expect(game.teacherPenalty).toBe(0);
    game.clock = 0;
    game.step({ forward: 0, right: 0, run: false }, 0.05);
    game.interact();
    expect(game.seated).toBe(false);
    game.interact();
    expect(game.seated).toBe(true);
  });
  it("allows Rafi to re-seat before the teacher faces the class", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.seated = false;
    game.player().pos = campusPosition({ x: 5, z: 3.1 });
    game.clock = 16.8;
    game.interact();
    game.step({ forward: 0, right: 0, run: false }, 0.3);
    expect(game.seated).toBe(true);
    expect(game.mode).toBe("play");
  });
  it("mounting the level five bike speeds movement and enables bonnet camera", () => {
    const game = new BunkGame();
    game.loadLevel(5);
    game.mode = "play";
    game.player().pos = campusPosition({ x: 22, z: 11.8 });
    game.interact();
    expect(game.vehicle).toBe("bike");
    game.player().pos = campusPosition({ x: 30, z: 17 });
    const walker = new BunkGame();
    walker.loadLevel(5);
    walker.mode = "play";
    walker.player().pos = campusPosition({ x: 30, z: 17 });
    walker.cameraYaw = Math.PI;
    game.cameraYaw = Math.PI;
    const startingZ = game.player().pos.z;
    const walkingZ = walker.player().pos.z;
    game.step({ forward: 1, right: 0, run: false }, 0.8);
    walker.step({ forward: 1, right: 0, run: false }, 0.8);
    expect(game.player().pos.z - startingZ).toBeGreaterThan(walker.player().pos.z - walkingZ);
    game.cameraMode = "bonnet";
    expect(game.cameraMode).toBe("bonnet");
  });
  it("accelerates and brakes the bicycle using mobile-compatible input", () => {
    const game = new BunkGame();
    game.loadLevel(5);
    game.mode = "play";
    game.vehicle = "bike";
    game.step({ forward: 1, right: 0, run: false }, 0.5);
    const speedAfterThrottle = game.vehicleSpeed;
    game.step({ forward: 0, right: 0, run: false, brake: true }, 0.1);
    expect(speedAfterThrottle).toBeGreaterThan(0);
    expect(game.vehicleSpeed).toBeLessThan(speedAfterThrottle);
  });
  it("tells the player to take the bag first at a locked door", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.player().pos = campusPosition({ x: 13, z: 4.05 });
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
    game.player().pos = campusPosition({ x: 5.55, z: 3.1 });
    game.interact();
    expect(game.inventory.has("bag")).toBe(true);
    game.player().pos = campusPosition({ x: 13, z: 4.05 });
    game.interact();
    expect(game.mode).toBe("excuse");
    expect(game.flags.has("door_open")).toBe(false);
    game.chooseExcuse("bathroom");
    expect(game.flags.has("door_open")).toBe(true);
  });
  it("places the bag within immediate reach of Rafi's starting bench", () => {
    const game = new BunkGame();
    const bag = game.level.interactables.find((item) => item.id === "bag");
    expect(bag?.at).toEqual(campusPosition({ x: 5.55, z: 3.1 }));
    expect(game.player().pos).toEqual(campusPosition({ x: 5, z: 3.1 }));
  });
  it("places the level 2 bag beside Rafi at the start", () => {
    const level = FIRST_LEVELS[1];
    expect(level).toBeDefined();
    const bag = level?.interactables.find((item) => item.id === "bag");
    expect(bag?.at).toEqual(campusPosition({ x: 5.55, z: 1.8 }));
    expect(Math.hypot((bag?.at.x ?? 0) - campusPosition({ x: 5, z: 1.3 }).x, (bag?.at.z ?? 0) - campusPosition({ x: 5, z: 1.3 }).z)).toBeLessThan(1.3);
  });
  it("skips punishment and restores the latest checkpoint", () => {
    const game = new BunkGame();
    game.mode = "play";
    game.inventory.add("bag");
    game.flags.add("door_open");
    game.player().pos = campusPosition({ x: 10, z: 9 });
    game.makeCheckpoint("ক্লাসরুম");
    game.player().pos = campusPosition({ x: 3, z: 3 });
    game.capture();
    expect(game.mode).toBe("play");
    expect(game.player().pos).toEqual(campusPosition({ x: 10, z: 9 }));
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
    game.player().pos = campusPosition({ x: 11, z: 14.2 });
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
    boss.meter = 99.5;
    game.stepGuard(boss, false, 0.05);
    expect(game.stats.catches).toBe(1);
  });
  it("lets Rafi leave and re-enter any city vehicle he parked", () => {
    const game = new BunkGame();
    game.loadLevel(CITY_PROTOTYPE.num);
    game.mode = "play";
    game.player().pos = { x: 153, z: 146 };
    game.interact();
    expect(game.vehicle).toBe("car");
    game.toggleVehicle();
    expect(game.vehicle).toBe("none");
    game.toggleVehicle();
    expect(game.vehicle).toBe("car");
  });
});

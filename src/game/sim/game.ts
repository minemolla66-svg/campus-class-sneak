import { classifyTiming, resolveDelivery, resolveShot, retryTarget } from "./cricket";
import type { Shot } from "./cricket";
import { angleDiff, angleTo, dist, inRect, mulberry32, segmentHitsRect } from "./geometry";
import { cameraMovement, DEFAULT_CAMERA_YAW } from "./input";
import type { GameInput } from "./input";
import { getLevel } from "./levels/first-chapter";
import { computeStars, EMPTY_SAVE, mergeStars, nextReputation } from "./progress";
import type { RunStats, SaveData } from "./progress";
import { stepMotion } from "./physics";
import { alertLevel, CHASE_GIVE_UP_SECONDS, clampMeter, FACE_TO_FACE_RANGE, RECOVERY_SAFE_SECONDS, SUSPICION, suspicionRate, TEACHER_CYCLE_SECONDS, TEACHER_WARNING_SECONDS, TEACHER_WRITES_SECONDS } from "./suspicion";
import { playGameSound, resetGameAudio, unlockGameAudio } from "./audio";
import type { CharId, DialogChoice, ExcuseId, GuardDef, Interactable, ItemId, LevelDef, Move, Phase, SideMission, Vec2, VehicleKind } from "./types";
import { VEHICLE_SPECS } from "./vehicles";
import { FootballGame } from "./football";
import { getCityChunk } from "./city/chunk-grid";
import { createTraffic, stepTraffic, collisionWithTraffic } from "./city/traffic";
import type { TrafficState } from "./city/traffic";
import { FootballMatch } from "./football/match";
import type { ShopItem } from "./types";

export const WALK_SPEED = 2.5;
export const RUN_SPEED = 4.6;
export const CROUCH_SPEED = 1.25;
export const PLAYER_RADIUS = 0.2;
const CITY_RACE_CHECKPOINTS: Array<Vec2> = [{ x: 150, z: 120 }, { x: 150, z: 75 }, { x: 150, z: 34 }];
export type GameMode = "planning" | "play" | "dialog" | "excuse" | "acting" | "match" | "football" | "football3v3" | "carrom" | "ferry" | "complete" | "failed";

export interface CarromState {
  score: number;
  shots: number;
  result: string;
}

export interface Person {
  id: CharId;
  pos: Vec2;
  yaw: number;
  joined: boolean;
}

export interface GuardState {
  def: GuardDef;
  pos: Vec2;
  yaw: number;
  waypoint: number;
  wait: number;
  meter: number;
  lost: number;
  distracted: number;
  away: boolean;
}

export interface CricketState {
  runs: number;
  wickets: number;
  ball: number;
  marker: number;
  clock: number;
  cooldown: number;
  retries: number;
  result: string;
  finished: boolean;
  won: boolean;
  batter: "rafi" | "motu";
  bowling: boolean;
  defendRuns: number;
  defendBalls: number;
  event: string;
}

interface Checkpoint {
  pos: Vec2;
  flags: Array<string>;
  inventory: Array<ItemId>;
  seated: boolean;
  phase: Phase;
  label: string;
}

export interface Objective {
  text: string;
  target: Vec2 | null;
  index: number;
  total: number;
}

export class BunkGame {
  level: LevelDef = getLevel(1);
  mode: GameMode = "planning";
  paused = false;
  phase: Phase = "escape";
  party: Array<Person> = [];
  active: CharId = "rafi";
  guards: Array<GuardState> = [];
  flags = new Set<string>();
  inventory = new Set<ItemId>();
  clock = 0;
  returnClock = 0;
  crouching = false;
  move: Move = "idle";
  velocity: Vec2 = { x: 0, z: 0 };
  teacherWatching = false;
  teacherWarning = false;
  cameraYaw = DEFAULT_CAMERA_YAW;
  cameraPitch = 0;
  cameraZoom = 1;
  teacherPenalty = 0;
  wanted = 0;
  caughtFlash = 0;
  seated = false;
  recoverySafe = 0;
  vehicle: "none" | VehicleKind = "none";
  parkedVehicle: { kind: VehicleKind; pos: Vec2 } | null = null;
  vehicleSpeed = 0;
  stamina = 100;
  bellAt: Vec2 | null = null;
  bellUntil = 0;
  activeMission: SideMission | null = null;
  completedMissions = new Set<SideMission>();
  raceActive = false;
  raceClock = 0;
  raceCheckpoint = 0;
  carrom: CarromState = { score: 0, shots: 0, result: "পকেটে গুটি ফেলো!" };
  traffic: TrafficState = createTraffic();
  footballMatch = new FootballMatch();
  brakingVehicle: VehicleKind | null = null;
  cameraMode: "chase" | "bonnet" | "first_person" = "first_person";
  teacherWasWarned = false;
  excuseClock = 0;
  dialogId = "";
  selectedExcuse: ExcuseId = "bathroom";
  pendingInteraction: Interactable | null = null;
  taps = 0;
  message = "";
  messageTime = 0;
  checkpoint: Checkpoint = { pos: { x: 5, z: 1.3 }, flags: [], inventory: [], seated: true, phase: "escape", label: "ক্লাসরুম" };
  stats: RunStats = { reachedMatch: false, wonMatch: false, maxMeter: 0, escapeSeconds: 0, sleeperWoke: false, catches: 0, routeRoof: false };
  save: SaveData = { ...EMPTY_SAVE, stars: {} };
  cricket: CricketState = this.freshMatch(0);
  football = new FootballGame();
  rng: () => number = mulberry32(42);

  constructor() {
    this.loadLevel(1);
  }

  freshMatch(retries: number): CricketState {
    return { runs: 0, wickets: 0, ball: 0, marker: 0, clock: 0, cooldown: 0, retries, result: "১২ রান দরকার, ৬ বল বাকি", finished: false, won: false, batter: "rafi", bowling: false, defendRuns: 0, defendBalls: 0, event: "" };
  }

  loadLevel(num: number): void {
    this.level = getLevel(num);
    this.mode = "planning";
    this.phase = "escape";
    this.active = "rafi";
    this.flags = new Set();
    this.inventory = new Set();
    this.clock = 0;
    this.returnClock = 0;
    this.velocity = { x: 0, z: 0 };
    this.excuseClock = 0;
    this.paused = false;
    this.crouching = false;
    this.teacherPenalty = 0;
    this.wanted = 0;
    this.caughtFlash = 0;
    this.teacherWatching = false;
    this.teacherWarning = false;
    this.seated = num === 1;
    this.recoverySafe = 0;
    this.vehicle = "none";
    this.parkedVehicle = null;
    this.vehicleSpeed = 0;
    this.stamina = 100;
    this.bellAt = null;
    this.bellUntil = 0;
    this.activeMission = null;
    this.completedMissions.clear();
    this.raceActive = false;
    this.raceClock = 0;
    this.raceCheckpoint = 0;
    this.carrom = { score: 0, shots: 0, result: "পকেটে গুটি ফেলো!" };
    this.traffic = createTraffic();
    this.footballMatch = new FootballMatch();
    this.brakingVehicle = null;
    this.cameraMode = "first_person";
    this.cameraYaw = 0;
    this.cameraPitch = 0;
    this.cameraZoom = num === 6 ? 2 : 1;
    if (num === 6) {
      this.cameraYaw = 0;
    }
    this.teacherWasWarned = false;
    resetGameAudio();
    this.message = "";
    this.messageTime = 0;
    this.stats = { reachedMatch: false, wonMatch: false, maxMeter: 0, escapeSeconds: 0, sleeperWoke: false, catches: 0, routeRoof: false };
    this.party = this.level.team.map((id) => ({ id, pos: { ...(this.level.spawns[id] ?? { x: 5, z: 1.3 }) }, yaw: Math.PI, joined: id === "rafi" || id === "fatik" || this.level.num === 5 }));
    this.selectedExcuse = this.level.excuses[0] ?? "bathroom";
    this.cricket = this.freshMatch(0);
    this.football = new FootballGame();
    this.resetGuards();
    this.makeCheckpoint("ক্লাসরুম");
  }

  resetGuards(): void {
    this.guards = this.level.guards.map((def) => {
      const route = this.phase === "return" ? (def.returnRoute ?? def.route) : def.route;
      const first = route[0];
      const pos = { ...(first?.at ?? { x: 0, z: 0 }) };
      return { def, pos, yaw: angleTo(pos, first?.look ?? { x: pos.x, z: pos.z + 1 }), waypoint: 0, wait: first?.wait ?? 0, meter: 0, lost: 0, distracted: 0, away: first?.away ?? false };
    });
  }

  player(): Person {
    return this.party.find((person) => person.id === this.active) ?? { id: "rafi", pos: { x: 5, z: 1.3 }, yaw: 0, joined: true };
  }

  begin(): void {
    unlockGameAudio();
    this.dialogId = this.level.introDialog;
    this.mode = "dialog";
  }

  notice(text: string): void {
    this.message = text;
    this.messageTime = 4;
  }

  collectMoney(amount: number): void {
    if (amount > 0) {
      this.save.coins += amount;
    }
  }

  purchaseItem(item: ShopItem): boolean {
    const prices: Record<ShopItem, number> = { singara: 10, biscuit: 6, ice_cream: 8, tea: 5 };
    const stamina: Record<ShopItem, number> = { singara: 30, biscuit: 18, ice_cream: 12, tea: 8 };
    const price = prices[item];
    if (this.save.coins < price) {
      this.notice("কয়েন কম");
      return false;
    }
    this.save.coins -= price;
    this.stamina = Math.min(100, this.stamina + stamina[item]);
    this.notice(`${item === "tea" ? "চা" : item === "singara" ? "সিঙ্গাড়া" : item === "biscuit" ? "বিস্কুট" : "আইসক্রিম"} খেয়ে স্ট্যামিনা বাড়ল`);
    return true;
  }

  objective(): Objective {
    if (this.raceActive) {
      return { text: "নদীর ঘাটে সাইকেল রেস", target: CITY_RACE_CHECKPOINTS[this.raceCheckpoint] ?? null, index: this.raceCheckpoint, total: CITY_RACE_CHECKPOINTS.length };
    }
    if (this.activeMission === "bike_delivery") {
      return { text: "ফটিকের সাইকেল পৌঁছে দাও", target: { x: 150, z: 102 }, index: 0, total: 1 };
    }
    if (this.activeMission === "ball_rescue") {
      const crossedWall = this.flags.has("ball_wall_crossed");
      return { text: crossedWall ? "দেয়ালের ওপাশ থেকে বল কুড়াও" : "দেয়াল টপকে বলের কাছে যাও", target: crossedWall ? { x: 150, z: 112 } : { x: 150, z: 108 }, index: Number(crossedWall), total: 2 };
    }
    const steps = this.phase === "escape" ? this.level.escapeSteps : this.level.returnSteps;
    const index = steps.findIndex((step) => !step.flags.every((flag) => this.flags.has(flag)));
    const step = steps[index];
    return { text: step?.text ?? "মাঠে ম্যাচ শুরু করো", target: step?.target ?? null, index: index < 0 ? steps.length : index, total: steps.length };
  }

  available(item: Interactable): boolean {
    return (item.phase === undefined || item.phase === this.phase)
      && (item.startMatch !== true || this.flags.has(this.level.leftSchoolFlag))
      && (item.once !== true || !(item.setFlags ?? []).every((flag) => this.flags.has(flag)))
      && (item.requireFlags ?? []).every((flag) => this.flags.has(flag))
      && (item.requireItem === undefined || this.inventory.has(item.requireItem))
      && (item.requireChar === undefined || item.requireChar === this.active)
      && (item.requireVehicle === undefined || item.requireVehicle === this.vehicle)
      && (item.requireGuardAway === undefined || this.guards.some((guard) => guard.def.id === item.requireGuardAway && (guard.away || guard.distracted > 0)))
      && (item.missionStart === undefined || this.activeMission === null)
      && (item.missionComplete === undefined || this.activeMission === item.missionComplete)
      && !(item.blockFlags ?? []).some((flag) => this.flags.has(flag));
  }

  nearest(): Interactable | null {
    return this.level.interactables.filter((item) => this.available(item) && dist(item.at, this.player().pos) <= (item.radius ?? 1.2)).toSorted((a, b) => dist(a.at, this.player().pos) - dist(b.at, this.player().pos))[0] ?? null;
  }

  interact(): void {
    if (this.mode !== "play" || this.paused) {
      return;
    }
    const item = this.nearest();
    if (item === null) {
      const locked = this.level.interactables.find((entry) => (entry.phase === undefined || entry.phase === this.phase)
        && dist(entry.at, this.player().pos) <= (entry.radius ?? 1.2)
        && (!(entry.requireFlags ?? []).every((flag) => this.flags.has(flag))
          || (entry.requireItem !== undefined && !this.inventory.has(entry.requireItem))
          || (entry.requireVehicle !== undefined && entry.requireVehicle !== this.vehicle)));
      if (locked === undefined) {
        this.notice("আরও কাছে যাও");
      } else if ((locked.requireFlags ?? []).includes("has_bag")) {
        this.notice("আগে বেঞ্চের পাশ থেকে ব্যাগটি নাও!");
      } else if (locked.requireItem === "key") {
        this.notice("আগে গেটের চাবি জোগাড় করো!");
      } else if (locked.requireItem === "tea" || locked.requireItem === "chocolate") {
        this.notice("দোকান থেকে চা বা চকলেট নিয়ে এসো!");
      } else if (locked.requireVehicle === "bike") {
        this.notice("আগে সাইকেলে ওঠো!");
      } else {
        this.notice(`আগে: ${this.objective().text}`);
      }
      return;
    }
    if (item.seat === true && this.phase === "escape" && this.seated) {
      if (this.teacherWarning) {
        this.notice("স্যার ঘুরছেন — বেঞ্চে বসে থাকো!");
      } else {
        this.seated = false;
        this.crouching = false;
        this.velocity = { x: 0, z: 0 };
        this.move = "idle";
        this.notice("বেঞ্চ থেকে উঠে দাঁড়িয়েছ");
      }
      return;
    }
    if (item.excuseDoor !== undefined) {
      this.pendingInteraction = item;
      this.mode = "excuse";
      return;
    }
    this.applyInteraction(item);
  }

  chooseExcuse(excuse: ExcuseId): void {
    this.selectedExcuse = excuse;
    if (excuse === "stomach") {
      this.taps = 0;
      this.mode = "acting";
      return;
    }
    this.finishExcuse();
  }

  finishExcuse(): void {
    this.mode = "play";
    if (this.pendingInteraction !== null) {
      this.applyInteraction(this.pendingInteraction);
      this.pendingInteraction = null;
      this.excuseClock = this.clock;
    }
  }

  applyInteraction(item: Interactable): void {
    if (item.startFootball === true) {
      if (this.vehicle !== "none") {
        this.notice("আগে যানবাহন থেকে নামো");
        return;
      }
      if (item.id === "city_football") {
        this.footballMatch = new FootballMatch();
        this.footballMatch.start();
        this.mode = "football3v3";
        return;
      }
      this.football = new FootballGame();
      this.mode = "football";
      return;
    }
    if (item.startCarrom === true) {
      this.carrom = { score: 0, shots: 0, result: "পকেটে গুটি ফেলো!" };
      this.mode = "carrom";
      return;
    }
    if (item.startFerry === true) {
      this.mode = "ferry";
      return;
    }
    if (item.startRace === true) {
      this.raceActive = true;
      this.raceClock = 0;
      this.raceCheckpoint = 0;
      this.vehicle = "bike";
      this.vehicleSpeed = 0;
      this.brakingVehicle = null;
      this.cameraMode = "chase";
      this.notice("সাইকেল রেস শুরু! নদীর ঘাটের চেকপয়েন্ট ধরো");
      return;
    }
    if (item.openBarrier !== undefined) {
      playGameSound("door");
    }
    if (item.id === "rickshaw") {
      playGameSound("rickshaw");
    }
    if (item.cost !== undefined && this.save.coins < item.cost) {
      this.notice("কয়েন কম");
      return;
    }
    this.save.coins -= item.cost ?? 0;
    this.save.coins += item.rewardCoins ?? 0;
    if (item.restoreStamina !== undefined) {
      this.stamina = Math.min(100, this.stamina + item.restoreStamina);
    }
    if (item.missionStart !== undefined) {
      this.activeMission = item.missionStart;
      this.notice(item.missionStart === "bike_delivery" ? "সাইকেল পৌঁছে দাও!" : "দেয়ালের ওপাশ থেকে বলটা উদ্ধার করো!");
    }
    if (item.missionComplete !== undefined) {
      this.completedMissions.add(item.missionComplete);
      this.activeMission = null;
      this.notice("মিশন শেষ! পকেট মানি পেয়েছ");
    }
    for (const flag of item.setFlags ?? []) {
      this.flags.add(flag);
    }
    if (item.give !== undefined) {
      this.inventory.add(item.give);
    }
    if (item.consumes !== undefined) {
      this.inventory.delete(item.consumes);
    }
    if (item.vehicle !== undefined) {
      this.vehicle = item.vehicle;
      this.parkedVehicle = { kind: item.vehicle, pos: { ...item.at } };
      this.flags.add(`vehicle_taken_${item.id}`);
      this.cameraMode = item.vehicle === "car" ? "bonnet" : "chase";
      this.notice("যানবাহনে উঠেছ");
      window["__lovableEvents"]?.track?.("project.vehicle_boarded", { vehicle_type: this.vehicle });
    }
    if (item.joinChar !== undefined) {
      const friend = this.party.find((person) => person.id === item.joinChar);
      if (friend !== undefined) {
        friend.joined = true;
      }
    }
    if (item.climb !== undefined) {
      this.player().pos = { ...(this.phase === "escape" ? item.climb.b : item.climb.a) };
      this.velocity = { x: 0, z: 0 };
    }
    if (item.teleport !== undefined) {
      this.player().pos = { ...item.teleport };
      this.velocity = { x: 0, z: 0 };
    }
    if (item.checkpoint !== undefined) {
      this.makeCheckpoint(item.checkpoint);
      this.notice(`চেকপয়েন্ট: ${item.checkpoint}`);
    }
    this.stats.routeRoof = this.flags.has("route_roof");
    if (item.startMatch === true) {
      this.startMatch();
      return;
    }
    if (item.seat === true) {
      if (this.phase === "escape") {
        this.seated = true;
        this.player().pos = { ...item.at };
        this.velocity = { x: 0, z: 0 };
        this.crouching = false;
        this.move = "idle";
        this.teacherPenalty = 0;
        this.notice("বেঞ্চে বসে পড়েছ — স্যার তোমাকে দেখছেন না");
      } else {
        this.complete();
      }
      return;
    }
    if (item.dialog !== undefined) {
      this.dialogId = item.dialog;
      this.mode = "dialog";
    }
  }

  chooseDialog(choice: DialogChoice | null): void {
    const definition = this.level.dialogs[this.dialogId];
    for (const flag of choice?.setFlags ?? []) {
      this.flags.add(flag);
    }
    if (choice?.restoreCheckpoint === true) {
      this.restoreCheckpoint();
    }
    if (choice?.toast !== undefined) {
      this.notice(choice.toast);
    }
    const next = choice?.next ?? definition?.next;
    if (choice?.teleport !== undefined) {
      this.player().pos = { ...choice.teleport };
      this.velocity = { x: 0, z: 0 };
    }
    if (next === undefined) {
      this.mode = "play";
    } else {
      this.dialogId = next;
    }
  }

  makeCheckpoint(label: string): void {
    this.checkpoint = { pos: { ...this.player().pos }, flags: [...this.flags], inventory: [...this.inventory], seated: this.seated, phase: this.phase, label };
  }

  restoreCheckpoint(): void {
    this.player().pos = { ...this.checkpoint.pos };
    this.velocity = { x: 0, z: 0 };
    this.flags = new Set(this.checkpoint.flags);
    this.inventory = new Set(this.checkpoint.inventory);
    this.seated = this.checkpoint.seated;
    this.crouching = false;
    this.vehicle = "none";
    this.vehicleSpeed = 0;
    this.brakingVehicle = null;
    this.cameraMode = "first_person";
    this.teacherPenalty = 0;
    this.recoverySafe = RECOVERY_SAFE_SECONDS;
    this.phase = this.checkpoint.phase;
    this.mode = "play";
    this.resetGuards();
    this.notice("চেকপয়েন্ট থেকে আবার!");
  }

  capture(): void {
    if (this.mode !== "play" || this.recoverySafe > 0) {
      return;
    }
    playGameSound("caught");
    this.stats.catches += 1;
    this.caughtFlash = 1.1;
    this.restoreCheckpoint();
    this.notice("ধরা পড়েছ — নিরাপদ জায়গা থেকে আবার চল!");
  }

  tapActing(): void {
    this.taps += 1;
    if (this.mode === "acting" && this.taps >= 8) {
      this.finishExcuse();
    }
  }

  toggleVehicle(): void {
    if (this.mode !== "play" || this.paused) {
      return;
    }
    if (this.vehicle !== "none") {
      this.parkedVehicle = { kind: this.vehicle, pos: { ...this.player().pos } };
      const vehicleType = this.vehicle;
      this.vehicle = "none";
      this.vehicleSpeed = 0;
      this.brakingVehicle = null;
      this.velocity = { x: 0, z: 0 };
      this.cameraMode = "first_person";
      window["__lovableEvents"]?.track?.("project.vehicle_exited", { vehicle_type: vehicleType });
      return;
    }
    if (this.parkedVehicle !== null && dist(this.player().pos, this.parkedVehicle.pos) <= 1.8) {
      this.vehicle = this.parkedVehicle.kind;
      this.cameraMode = this.vehicle === "car" ? "bonnet" : "chase";
      window["__lovableEvents"]?.track?.("project.vehicle_boarded", { vehicle_type: this.vehicle });
    } else {
      this.notice("যানবাহনের কাছে যাও");
    }
  }

  ringBell(): void {
    if (this.mode !== "play" || this.paused || this.vehicle === "none") {
      return;
    }
    playGameSound("rickshaw");
    this.bellAt = { ...this.player().pos };
    this.bellUntil = this.clock + 4;
    window["__lovableEvents"]?.track?.("project.vehicle_bell_horn_rung", { vehicle_type: this.vehicle });
    for (const guard of this.guards) {
      if (dist(guard.pos, this.player().pos) < 5) {
        guard.yaw = angleTo(guard.pos, this.player().pos);
      }
    }
  }

  useItem(item: "stone" | "chocolate"): void {
    if (!this.inventory.has(item) || this.mode !== "play") {
      return;
    }
    const guard = this.guards.toSorted((a, b) => dist(a.pos, this.player().pos) - dist(b.pos, this.player().pos))[0];
    if (guard === undefined || (item === "chocolate" && dist(guard.pos, this.player().pos) > 2)) {
      this.notice("চকলেট দিতে আরও কাছে যাও");
      return;
    }
    this.inventory.delete(item);
    guard.meter = clampMeter(guard.meter - (item === "stone" ? 20 : 25));
    guard.distracted = item === "stone" ? 12 : 30;
    guard.yaw += Math.PI;
    this.notice(item === "stone" ? "ঢিলের শব্দে পাহারাদার অন্যদিকে!" : "চকলেট পেয়ে খাতা ভুলে গেলেন!");
  }

  startMatch(): void {
    this.stats.reachedMatch = true;
    this.stats.escapeSeconds = this.clock;
    this.cricket = this.freshMatch(this.cricket.retries);
    this.cricket.result = `${retryTarget(this.level.match.target, this.cricket.retries)} রান দরকার, ${this.level.match.balls} বল বাকি`;
    this.mode = "match";
  }

  playShot(shot: Shot): void {
    const match = this.cricket;
    if (this.mode !== "match" || match.finished || match.cooldown > 0 || match.event !== "") {
      return;
    }
    const timing = classifyTiming(match.marker, this.level.match.wet === true ? 0.8 : 1);
    const result = match.bowling
      ? resolveDelivery({ style: this.active === "nira" ? "spin" : "fast", line: "middle", length: "good", timing, lastOver: true }, this.rng)
      : resolveShot(shot, timing, this.rng, match.batter);
    playGameSound("bat");
    if (result.runs >= 4) {
      playGameSound("crowd");
    }
    match.result = result.text;
    match.cooldown = 1.6;
    match.clock = 0;
    if (match.bowling) {
      match.defendRuns += result.runs;
      match.defendBalls += 1;
      if (match.defendBalls >= (this.level.match.bowlingDefend?.balls ?? 4)) {
        match.finished = true;
        match.won = match.defendRuns <= (this.level.match.bowlingDefend?.maxRuns ?? 5);
      }
      return;
    }
    match.runs += result.runs;
    match.wickets += Number(result.out);
    match.ball += 1;
    if (match.runs >= retryTarget(this.level.match.target, match.retries)) {
      if (this.level.match.bowlingDefend === undefined) {
        match.finished = true;
        match.won = true;
      } else {
        match.bowling = true;
        match.result = "এবার শেষ চার বল বোলিং — ৬ রানের নিচে আটকাও!";
      }
    } else if (match.ball >= this.level.match.balls || match.wickets >= this.level.match.wickets) {
      match.finished = true;
    }
    if (!match.finished && match.ball === this.level.match.fatherCallBall) {
      match.event = "বাবার ফোন!";
    }
    if (!match.finished && match.ball === this.level.match.sirComingBall) {
      match.event = "স্যার আসছেন! সবাই ঝোপে!";
    }
  }

  shootFootball(direction: -1 | 0 | 1): void {
    if (this.mode !== "football" || this.paused) {
      return;
    }
    this.football.shoot(direction);
  }

  footballBeginCharge(): void {
    if (this.mode === "football3v3") {
      this.footballMatch.beginCharge();
    }
  }

  footballShoot(): void {
    if (this.mode === "football3v3") {
      this.footballMatch.shoot(0.5);
    }
  }

  footballPass(): void {
    if (this.mode === "football3v3") {
      this.footballMatch.pass();
    }
  }

  footballTackle(): void {
    if (this.mode === "football3v3") {
      this.footballMatch.tackle();
    }
  }

  leaveFootball(): void {
    if (this.mode === "football" || this.mode === "football3v3") {
      this.mode = "play";
      this.velocity = { x: 0, z: 0 };
    }
  }

  strikeCarrom(aim: -1 | 0 | 1): void {
    if (this.mode !== "carrom" || this.carrom.score >= 3 || this.carrom.shots >= 8) {
      return;
    }
    this.carrom.shots += 1;
    if (this.rng() < 0.62) {
      this.carrom.score += 1;
      this.carrom.result = aim === 0 ? "গুটি পকেটে!" : "চমৎকার স্ট্রাইক!";
    } else {
      this.carrom.result = "গুটি মিস — আবার নিশানা করো";
    }
    if (this.carrom.score >= 3 || this.carrom.shots >= 8) {
      this.carrom.result = `খেলা শেষ · ${this.carrom.score} গুটি পকেটে`;
      if (this.carrom.score >= 2) {
        this.save.coins += 10;
      }
    }
  }

  leaveCarrom(): void {
    if (this.mode === "carrom") {
      this.mode = "play";
    }
  }

  crossFerry(): void {
    if (this.mode !== "ferry") {
      return;
    }
    if (this.save.coins < 5) {
      this.notice("খেয়া পার হতে ৫ কয়েন লাগবে");
      this.mode = "play";
      return;
    }
    this.save.coins -= 5;
    this.player().pos = this.player().pos.z > 30 ? { x: 150, z: 5 } : { x: 150, z: 55 };
    this.velocity = { x: 0, z: 0 };
    this.mode = "play";
    this.notice("খেয়া পার হয়ে গেছ!");
  }

  leaveFerry(): void {
    if (this.mode === "ferry") {
      this.mode = "play";
    }
  }

  returnToClass(): void {
    this.stats.wonMatch = this.cricket.won;
    this.flags.add("match_won");
    this.phase = "return";
    this.returnClock = 0;
    this.player().pos = { ...this.level.returnSpawn };
    this.velocity = { x: 0, z: 0 };
    this.seated = false;
    this.vehicle = "none";
    this.vehicleSpeed = 0;
    this.brakingVehicle = null;
    this.cameraMode = "first_person";
    this.mode = "play";
    this.resetGuards();
    this.makeCheckpoint("ফেরার শুরু");
    this.notice("ঘণ্টার আগে নিজের বেঞ্চে ফিরো!");
  }

  complete(): void {
    if (this.phase !== "return" || this.mode === "complete") {
      return;
    }
    playGameSound("success");
    const stars = computeStars(this.level.starRule, this.stats);
    const previous = this.save.stars[String(this.level.num)];
    this.save.stars[String(this.level.num)] = mergeStars(previous, stars);
    if (previous === undefined) {
      this.save.coins += this.level.coins;
    }
    this.save.unlocked = Math.max(this.save.unlocked, Math.min(5, this.level.num + 1));
    this.save.rep = nextReputation(this.save.rep, this.stats.catches);
    this.mode = "complete";
  }

  step(input: GameInput, dt: number): void {
    if (this.paused) {
      return;
    }
    this.caughtFlash = Math.max(0, this.caughtFlash - dt);
    this.messageTime = Math.max(0, this.messageTime - dt);
    if (this.mode === "football") {
      const goals = this.football.goals;
      this.football.step(dt);
      if (this.football.goals > goals) {
        playGameSound("crowd");
      }
      return;
    }
    if (this.mode === "football3v3") {
      this.footballMatch.step(dt);
      if (this.footballMatch.state.mode === "finished") {
        this.mode = "play";
      }
      return;
    }
    if (this.mode === "carrom" || this.mode === "ferry") {
      return;
    }
    if (this.mode === "match") {
      this.clock += dt;
      this.cricket.cooldown = Math.max(0, this.cricket.cooldown - dt);
      if (!this.cricket.finished && this.cricket.event === "" && this.cricket.cooldown === 0) {
        this.cricket.clock += dt;
        const speed = this.level.match.slowFirst === true && this.cricket.ball === 0 ? 0.4 : 0.6;
        this.cricket.marker = (1 - Math.cos(this.cricket.clock * speed * Math.PI * 2)) / 2;
      }
      return;
    }
    if (this.mode !== "play") {
      return;
    }
    this.clock += dt;
    this.recoverySafe = Math.max(0, this.recoverySafe - dt);
    if (this.phase === "return") {
      this.returnClock += dt;
      if (this.returnClock >= this.level.returnTime) {
        this.mode = "failed";
        return;
      }
    }
    const player = this.player();
    if (this.level.num === 6) {
      stepTraffic(this.traffic, dt);
      for (const vehicle of this.traffic.vehicles) {
        vehicle.halted = collisionWithTraffic(vehicle, player.pos);
        if (vehicle.halted && this.vehicle !== "none") {
          this.vehicleSpeed = 0;
          this.player().pos.x += vehicle.position.x < player.pos.x ? 0.55 : -0.55;
          this.player().pos.z += vehicle.position.z < player.pos.z ? 0.55 : -0.55;
          this.notice("ট্রাফিকের ধাক্কা — গতি থেমে গেছে");
        }
      }
    }
    if (this.raceActive) {
      this.raceClock += dt;
      const checkpoint = CITY_RACE_CHECKPOINTS[this.raceCheckpoint];
      if (checkpoint !== undefined && dist(player.pos, checkpoint) < 5) {
        this.raceCheckpoint += 1;
        if (this.raceCheckpoint >= CITY_RACE_CHECKPOINTS.length) {
          this.raceActive = false;
          this.vehicle = "none";
          this.vehicleSpeed = 0;
          this.save.coins += Math.max(10, 60 - Math.floor(this.raceClock / 5));
          this.notice(`Ռেস শেষ! ${Math.floor(this.raceClock)} সেকেন্ডে ঘাটে পৌঁছেছ`);
        } else {
          this.notice("চেকপয়েন্ট পেরিয়েছ!");
        }
      }
      if (this.raceClock >= 180) {
        this.raceActive = false;
        this.vehicle = "none";
        this.vehicleSpeed = 0;
        this.notice("রেসের সময় শেষ — আবার চেষ্টা করো");
      }
    }
    if (input.run && this.vehicle === "none" && this.stamina > 0) {
      this.stamina = Math.max(0, this.stamina - dt * 13);
    } else {
      this.stamina = Math.min(100, this.stamina + dt * 5);
    }
    const teacherPhase = this.clock % TEACHER_CYCLE_SECONDS;
    this.teacherWatching = this.level.num === 1
      && this.phase === "escape"
      && teacherPhase >= TEACHER_WRITES_SECONDS + TEACHER_WARNING_SECONDS;
    this.teacherWarning = this.level.num === 1
      && this.phase === "escape"
      && teacherPhase >= TEACHER_WRITES_SECONDS
      && teacherPhase < TEACHER_WRITES_SECONDS + TEACHER_WARNING_SECONDS;
    if (this.teacherWarning && !this.teacherWasWarned) {
      playGameSound("warning");
    }
    this.teacherWasWarned = this.teacherWarning;
    const movement = cameraMovement(input.forward, input.right, this.cameraYaw);
    const speedBase = this.crouching ? CROUCH_SPEED : input.run && this.stamina > 0 ? RUN_SPEED : WALK_SPEED;
    let speed = speedBase;
    let direction = movement;
    if (this.vehicle === "none") {
      this.vehicleSpeed = 0;
      this.brakingVehicle = null;
    } else {
      const spec = VEHICLE_SPECS[this.vehicle];
      if (this.vehicleSpeed <= 0.05 && input.forward > 0) {
        this.player().yaw = Math.atan2(-Math.sin(this.cameraYaw), -Math.cos(this.cameraYaw));
      }
      if (input.brake === true || input.forward < 0) {
        this.vehicleSpeed = Math.max(0, this.vehicleSpeed - spec.braking * dt);
        if (this.brakingVehicle !== this.vehicle) {
          this.brakingVehicle = this.vehicle;
          window["__lovableEvents"]?.track?.("project.vehicle_braked", { vehicle_type: this.vehicle });
        }
      } else if (input.forward > 0) {
        this.brakingVehicle = null;
        this.vehicleSpeed = Math.min(spec.maxSpeed, this.vehicleSpeed + input.forward * spec.acceleration * dt);
      } else {
        this.brakingVehicle = null;
        this.vehicleSpeed = Math.max(0, this.vehicleSpeed - spec.coasting * dt);
      }
      this.player().yaw -= input.right * spec.steering * Math.min(1, this.vehicleSpeed / 3) * dt;
      direction = this.vehicleSpeed > 0.05
        ? { x: Math.sin(this.player().yaw), z: Math.cos(this.player().yaw) }
        : { x: 0, z: 0 };
      speed = this.vehicleSpeed;
    }
    const barriers = this.level.barriers.filter((barrier) => barrier.openFlag === undefined || !this.flags.has(barrier.openFlag));
    const motion = stepMotion(
      { position: player.pos, velocity: this.velocity },
      direction,
      speed,
      dt,
      this.vehicle === "none" ? PLAYER_RADIUS : VEHICLE_SPECS[this.vehicle].radius,
      this.level.width,
      this.level.height,
      barriers.map((barrier) => barrier.rect),
    );
    if (this.seated && this.phase === "escape") {
      const standingAttempt = movement.x !== 0 || movement.z !== 0 || input.run;
      if (standingAttempt && !this.teacherWarning) {
        this.seated = false;
        this.notice("বেঞ্চ ছেড়ে ওঠা হলো");
      }
      if (this.seated) {
        this.velocity = { x: 0, z: 0 };
      }
    }
    if (!this.seated || this.phase !== "escape") {
      player.pos = motion.position;
      this.velocity = motion.velocity;
    }
    const moving = Math.hypot(this.velocity.x, this.velocity.z) > 0.08;
    this.move = moving ? (this.crouching ? "crouch" : input.run ? "run" : "walk") : "idle";
    if (moving) {
      player.yaw = Math.atan2(this.velocity.x, this.velocity.z);
    }
    for (const friend of this.party) {
      if (friend.id !== this.active && friend.joined && dist(friend.pos, player.pos) > 1.1) {
        const blend = 1 - Math.exp(-2 * dt);
        friend.pos.x += (player.pos.x - friend.pos.x) * blend;
        friend.pos.z += (player.pos.z - friend.pos.z) * blend;
        friend.yaw = angleTo(friend.pos, player.pos);
      }
    }
    const inClass = this.level.classRects.some((rect) => inRect(player.pos, rect));
    if (this.level.num === 1) {
      const teacher = this.guards.find((guard) => guard.def.id === "sir");
      if (teacher !== undefined) {
        if (this.phase === "escape") {
          teacher.pos = { x: 13, z: 1.4 * 10 / 4.5 };
          const turnProgress = Math.min(1, Math.max(0, (teacherPhase - TEACHER_WRITES_SECONDS) / TEACHER_WARNING_SECONDS));
          teacher.yaw = this.teacherWatching ? 0 : this.teacherWarning ? Math.PI * (1 - turnProgress) : Math.PI;
        }
        if (this.phase === "escape" && this.seated) {
          this.teacherPenalty = 0;
        } else if (this.phase === "escape" && inClass && this.teacherWatching && !this.crouching && this.recoverySafe === 0
          && !barriers.some((barrier) => barrier.blocksSight && segmentHitsRect(teacher.pos, player.pos, barrier.rect))) {
          this.teacherPenalty = clampMeter(this.teacherPenalty + SUSPICION.teacherMove * dt);
          this.stats.maxMeter = Math.max(this.stats.maxMeter, this.teacherPenalty);
          if (this.teacherPenalty >= 100) {
            this.capture();
            return;
          }
        } else {
          this.teacherPenalty = Math.max(0, this.teacherPenalty + SUSPICION.decay * dt);
        }
      }
    } else if (this.phase === "escape" && inClass && this.teacherWatching && moving) {
      this.teacherPenalty += 15 * dt;
      this.stats.maxMeter = Math.max(this.stats.maxMeter, this.teacherPenalty);
      if (this.teacherPenalty >= 100) {
        this.capture();
        return;
      }
    } else {
      this.teacherPenalty = Math.max(0, this.teacherPenalty - 5 * dt);
    }
    if (this.flags.has("door_open") && this.clock - this.excuseClock > 120 && !this.flags.has(this.level.leftSchoolFlag)) {
      this.flags.add("sir_search");
    }
    const hidden = (this.crouching || this.seated) && this.level.hides.some((spot) => inRect(player.pos, spot.rect));
    if (this.level.num === 6) {
      const district = getCityChunk(player.pos)?.kind;
      const exposed = !hidden && (district === "market" || district === "tea-shop");
      this.wanted = exposed ? Math.min(100, this.wanted + dt * 1.8) : Math.max(0, this.wanted - dt * 3);
    }
    for (const guard of this.guards) {
      if (this.level.num === 1 && guard.def.id === "sir" && !this.flags.has("sir_search")) {
        continue;
      }
      if (guard.def.activeFlag !== undefined && !this.flags.has(guard.def.activeFlag)) {
        continue;
      }
      if (guard.def.phase !== undefined && guard.def.phase !== "both" && guard.def.phase !== this.phase) {
        continue;
      }
      this.stepGuard(guard, hidden, dt);
      if (this.mode !== "play") {
        return;
      }
    }
    for (const trigger of this.level.triggers) {
      if ((trigger.phase === undefined || trigger.phase === this.phase)
        && inRect(player.pos, trigger.rect)
        && (trigger.requireFlags ?? []).every((flag) => this.flags.has(flag))
        && !trigger.setFlags.every((flag) => this.flags.has(flag))) {
        for (const flag of trigger.setFlags) {
          this.flags.add(flag);
        }
        if (trigger.checkpoint !== undefined) {
          this.makeCheckpoint(trigger.checkpoint);
        }
        if (trigger.dialog !== undefined) {
          this.dialogId = trigger.dialog;
          this.mode = "dialog";
        }
      }
    }
  }

  stepGuard(guard: GuardState, hidden: boolean, dt: number): void {
    if (this.recoverySafe > 0) {
      guard.meter = 0;
      return;
    }
    const player = this.player();
    const definition = guard.def;
    if (guard.distracted > 0) {
      guard.distracted -= dt;
      guard.meter = Math.max(0, guard.meter - 5 * dt);
      if (guard.distracted <= 0) {
        guard.distracted = 0;
        guard.away = false;
      }
      return;
    }
    if (definition.sleeper === true && !this.stats.sleeperWoke) {
      if (dist(guard.pos, player.pos) < 2 && this.move === "run") {
        guard.meter = clampMeter(guard.meter + 20 * dt);
      }
      if (guard.meter >= 100) {
        this.stats.sleeperWoke = true;
        this.notice("হাশেম ভাই জেগে গেলেন!");
      } else {
        return;
      }
    }
    const distance = dist(guard.pos, player.pos);
    const sightRange = definition.view * 0.8 + (this.move === "run" ? 1 : 0);
    const blocked = this.level.barriers.some((barrier) => barrier.blocksSight && (barrier.openFlag === undefined || !this.flags.has(barrier.openFlag)) && segmentHitsRect(guard.pos, player.pos, barrier.rect));
    const uniformSuspicious = this.level.num === 6 && this.wanted >= 25 && distance < definition.view * 1.5;
    const seen = !hidden && !guard.away && (uniformSuspicious || (distance < sightRange && Math.abs(angleDiff(angleTo(guard.pos, player.pos), guard.yaw)) < definition.fov * Math.PI / 360)) && !blocked;
    const heard = !guard.away && !hidden && this.move !== "idle" && this.move !== "crouch" && distance < (this.move === "run" ? definition.hear.run : definition.hear.walk) && !blocked;
    guard.meter = clampMeter(guard.meter + suspicionRate({ seen, heard, close: distance < FACE_TO_FACE_RANGE, hidden, move: this.move, mult: this.active === "tunu" ? 1.2 : 1 }) * dt);
    this.stats.maxMeter = Math.max(this.stats.maxMeter, guard.meter);
    if (definition.boss === true && guard.meter >= 100) {
      this.capture();
      this.notice("জব্বার স্যার পুরোপুরি টের পেয়েছেন!");
      return;
    }
    const chasing = alertLevel(guard.meter) === "red";
    if (chasing && !seen) {
      guard.lost += dt;
      if (guard.lost >= CHASE_GIVE_UP_SECONDS) {
        guard.meter = 20;
        guard.lost = 0;
        this.notice("দৃষ্টির বাইরে! পাহারাদার ফিরে গেলেন");
      }
    } else {
      guard.lost = 0;
    }
    if (guard.meter >= 100 && distance < 0.65) {
      this.capture();
      return;
    }
    if (chasing && definition.watcher !== true) {
      const factor = Math.min(1, definition.runSpeed * dt / Math.max(0.01, distance));
      guard.pos.x += (player.pos.x - guard.pos.x) * factor;
      guard.pos.z += (player.pos.z - guard.pos.z) * factor;
      guard.yaw = angleTo(guard.pos, player.pos);
      return;
    }
    if (definition.watcher === true && guard.meter >= 100) {
      this.capture();
      return;
    }
    const route = this.phase === "return" ? (definition.returnRoute ?? definition.route) : definition.route;
    const point = route[guard.waypoint];
    if (point === undefined) {
      return;
    }
    if (guard.wait > 0) {
      guard.wait -= dt;
      if (point.look !== undefined) {
        guard.yaw = angleTo(guard.pos, point.look);
      }
      if (guard.wait <= 0) {
        guard.waypoint = (guard.waypoint + 1) % route.length;
      }
      return;
    }
    const target = route[guard.waypoint];
    if (target === undefined) {
      return;
    }
    const gap = dist(guard.pos, target.at);
    guard.yaw = angleTo(guard.pos, target.at);
    const fraction = Math.min(1, definition.speed * dt / Math.max(0.01, gap));
    guard.pos.x += (target.at.x - guard.pos.x) * fraction;
    guard.pos.z += (target.at.z - guard.pos.z) * fraction;
    if (gap < 0.1) {
      guard.wait = target.wait;
      guard.away = target.away ?? false;
      if (guard.wait === 0) {
        guard.waypoint = (guard.waypoint + 1) % route.length;
      }
    }
  }
}
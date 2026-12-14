export interface Vec2 {
  x: number;
  z: number;
}

export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export type CharId = "rafi" | "tunu" | "motu" | "nira" | "fatik";
export type ExcuseId = "bathroom" | "water" | "stomach" | "library" | "father" | "lab";
export type ItemId = "stone" | "chocolate" | "rope" | "key" | "umbrella" | "bag" | "singara" | "biscuit" | "ice_cream" | "tea";
export type Move = "idle" | "crouch" | "walk" | "run";
export type Phase = "escape" | "return";
export type VehicleKind = "bike" | "car" | "rickshaw" | "motorcycle";
export type SideMission = "bike_delivery" | "ball_rescue";
export type ShopItem = "singara" | "biscuit" | "ice_cream" | "tea";

export type ZoneKind =
  | "class"
  | "corridor"
  | "grass"
  | "alley"
  | "field"
  | "canteen"
  | "market"
  | "office"
  | "gate"
  | "road"
  | "lab"
  | "roof"
  | "building"
  | "mud"
  | "store";

export interface Zone {
  label: string;
  kind: ZoneKind;
  rect: Rect;
}

export type BarrierLook = "wall" | "low" | "high" | "door" | "gate" | "fence" | "bench";

export interface Barrier {
  id: string;
  rect: Rect;
  look: BarrierLook;
  render?: boolean;
  // Blocks guard sight.
  blocksSight: boolean;
  // The barrier disappears once this flag is set.
  openFlag?: string;
}

export type HideKind = "bush" | "grass" | "crowd" | "shadow" | "van" | "pillar";

export interface HideSpot {
  id: string;
  rect: Rect;
  kind: HideKind;
}

export interface NoiseArea {
  id: string;
  rect: Rect;
  kind: "water" | "brick";
  label: string;
}

export interface Waypoint {
  at: Vec2;
  wait: number;
  label: string;
  // Guard leaves the map here (tea break, office).
  away?: boolean;
  look?: Vec2;
}

export type GuardKind = "kashem" | "darwan" | "jabbar" | "shihab" | "aunty" | "shop" | "moto" | "sir" | "cctv";

export interface GuardDef {
  id: string;
  name: string;
  kind: GuardKind;
  route: Array<Waypoint>;
  returnRoute?: Array<Waypoint>;
  view: number;
  fov: number;
  hear: { walk: number; run: number; brk: number };
  speed: number;
  runSpeed: number;
  // Stationary watchers (aunty, shopkeeper, motorbike) catch by phoning home.
  watcher?: boolean;
  sleeper?: boolean;
  sleepAt?: Vec2;
  boss?: boolean;
  detours?: Array<Vec2>;
  phase?: Phase | "both";
  activeFlag?: string;
  // Hearing range for running on mud.
  mudRun?: number;
}

export interface Interactable {
  id: string;
  at: Vec2;
  radius?: number;
  label: string;
  phase?: Phase;
  requireFlags?: Array<string>;
  blockFlags?: Array<string>;
  requireChar?: CharId;
  requireVehicle?: VehicleKind;
  requireItem?: ItemId;
  requireGuardAway?: string;
  // Hidden once its setFlags are all set.
  once?: boolean;
  give?: ItemId;
  consumes?: ItemId;
  cost?: number;
  setFlags?: Array<string>;
  openBarrier?: string;
  excuseDoor?: { char: CharId; excuse?: ExcuseId; officeSeat?: Vec2 };
  climb?: { a: Vec2; b: Vec2 };
  teleport?: Vec2;
  sendChar?: { char: CharId; to: Vec2 };
  startMatch?: boolean;
  startFootball?: boolean;
  startCarrom?: boolean;
  startFerry?: boolean;
  startRace?: boolean;
  restoreStamina?: number;
  rewardCoins?: number;
  missionStart?: SideMission;
  missionComplete?: SideMission;
  seat?: boolean;
  vehicle?: VehicleKind;
  noise?: { radius: number; amount: number };
  freeze?: number;
  dialog?: string;
  checkpoint?: string;
  joinChar?: CharId;
  sendAway?: { guard: string; seconds: number };
}

export interface Trigger {
  id: string;
  rect: Rect;
  phase?: Phase;
  setFlags: Array<string>;
  requireFlags?: Array<string>;
  allParty?: boolean;
  blockFlags?: Array<string>;
  dialog?: string;
  checkpoint?: string;
}

export interface Step {
  text: string;
  flags: Array<string>;
  target?: Vec2;
}

export interface DialogChoice {
  label: string;
  setFlags?: Array<string>;
  highlight?: string;
  next?: string;
  teleport?: Vec2;
  restoreCheckpoint?: boolean;
  toast?: string;
}

export interface DialogDef {
  speaker: string;
  text: string;
  choices?: Array<DialogChoice>;
  next?: string;
}

export interface MatchConfig {
  opponent: string;
  target: number;
  balls: number;
  wickets: number;
  bowlers: Array<string>;
  idealPlay: string;
  slowFirst?: boolean;
  tunuDouble?: boolean;
  marketEvent?: boolean;
  fatherCallBall?: number;
  bowlingDefend?: { balls: number; maxRuns: number };
  switchBatsman?: boolean;
  sirComingBall?: number;
  wet?: boolean;
}

export type StarRule = "noSuspicion" | "fastExit" | "sleeperCalm" | "noCatch" | "roofRoute";

export interface HeadcountDef {
  startAfter: number;
  perBench: number;
  benches: number;
}

export interface LevelDef {
  num: number;
  title: string;
  subtitle: string;
  minutes: number;
  opponent: string;
  newSkill: string;
  twist: string;
  team: Array<CharId>;
  width: number;
  height: number;
  zones: Array<Zone>;
  barriers: Array<Barrier>;
  hides: Array<HideSpot>;
  noises: Array<NoiseArea>;
  interactables: Array<Interactable>;
  triggers: Array<Trigger>;
  guards: Array<GuardDef>;
  spawns: Partial<Record<CharId, Vec2>>;
  returnSpawn: Vec2;
  escapeSteps: Array<Step>;
  returnSteps: Array<Step>;
  returnTime: number;
  returnLabel: string;
  excuses: Array<ExcuseId>;
  classRects: Array<Rect>;
  // Flag meaning the party has left the school grounds.
  leftSchoolFlag: string;
  dialogs: Record<string, DialogDef>;
  introDialog: string;
  match: MatchConfig;
  matchSpot: Vec2;
  stars: [string, string, string];
  starRule: StarRule;
  coins: number;
  unlock: string;
  controlSwitch?: boolean;
  headcount?: HeadcountDef;
  rainFlag?: string;
  mudRects?: Array<Rect>;
  props?: Array<Prop>;
}

export interface Prop {
  kind: "tree" | "house" | "board" | "desk" | "stall" | "rickshaw" | "van" | "ladder" | "bricks" | "counter" | "bike" | "pillar" | "notice-board" | "lab-table" | "glass-cabinet" | "skeleton" | "beaker" | "bike-shed" | "car" | "motorcycle" | "bookshelf";
  at: Vec2;
  rot?: number;
  scale?: number;
}

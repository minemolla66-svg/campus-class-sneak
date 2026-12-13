import { r, v } from "../geometry";
import type { LevelDef, Vec2 } from "../types";
import { level1 } from "./level1";
import { cityBuildingBarriers, districtPosition } from "../city/layout";
import { getCityChunk, getCityChunkGrid } from "../city/chunk-grid";

export interface CityBuildingPlacement {
  id: string;
  kind: "home" | "apartment" | "shop" | "school";
  at: Vec2;
  width: number;
  depth: number;
  height: number;
  floors: number;
  facade: string;
  label?: string;
  modelUrl?: string;
}

export const CITY_BUILDINGS: ReadonlyArray<CityBuildingPlacement> = [
  { id: "home-west-1", kind: "home", at: v(4.5, 4.5), width: 4.8, depth: 4, height: 3.8, floors: 2, facade: "#d8d1c5" },
  { id: "home-west-2", kind: "home", at: v(13.5, 8), width: 4.2, depth: 4.2, height: 3.6, floors: 2, facade: "#d9c9b4" },
  { id: "home-south-1", kind: "home", at: v(4.5, 28), width: 4.8, depth: 4.2, height: 3.8, floors: 2, facade: "#cbd5d2" },
  { id: "home-south-2", kind: "home", at: v(13.5, 28), width: 4.5, depth: 4.2, height: 3.8, floors: 2, facade: "#d4caca" },
  { id: "north-apartments", kind: "apartment", at: v(39, 5), width: 6, depth: 5, height: 7.2, floors: 3, facade: "#cbd3d9" },
  { id: "corner-shop", kind: "shop", at: v(31, 5), width: 5, depth: 4, height: 3.4, floors: 1, facade: "#e5d7c1", label: "কর্নার শপ" },
  { id: "city-school", kind: "school", at: v(31, 11), width: 7, depth: 4, height: 4.4, floors: 2, facade: "#d6d5c8", label: "সিটি স্কুল" },
];

export const CITY_PROTOTYPE: LevelDef = {
  ...level1,
  num: 6,
  title: "মহল্লা শহর",
  subtitle: "স্কুল, বাজার, নদীঘাট ও ক্রিকেট · মুক্ত ঘোরাফেরা",
  minutes: 0,
  opponent: "নগর ক্রিকেট ক্লাব",
  newSkill: "শহরের রাস্তা, ট্রাফিক ও পথচারী",
  twist: "সাইকেল বা গাড়ি নিয়ে পঁচিশটি পাড়া ঘুরে দেখো",
  team: ["rafi", "fatik", "motu"],
  width: 300,
  height: 300,
  zones: getCityChunkGrid().map((chunk) => ({ label: chunk.label, kind: chunk.kind === "cricket" || chunk.kind === "field" ? "field" : "grass", rect: r(chunk.center.x - 30, chunk.center.z - 30, chunk.center.x + 30, chunk.center.z + 30) })),
  barriers: [
    ...cityBuildingBarriers(),
    { id: "ball-wall", rect: r(148, 108, 152, 108.3), look: "wall", blocksSight: true, render: false },
  ],
  hides: [
    { id: "tea-bench-hide", kind: "shadow", rect: r(148, 271, 152, 274) },
    { id: "alley-hide", kind: "shadow", rect: r(108, 93, 112, 98) },
    { id: "rickshaw-hide", kind: "van", rect: r(144, 152, 146, 156) },
    { id: "van-hide", kind: "van", rect: r(155, 151, 159, 155) },
  ],
  noises: [],
  interactables: [
    { id: "city_bike", at: v(147, 146), label: "সাইকেলে ওঠো", vehicle: "bike", setFlags: ["bike_mounted"], once: true },
    { id: "city_car", at: v(153, 146), label: "গাড়িতে ওঠো", vehicle: "car", setFlags: ["city_car_taken"], once: true, radius: 2 },
    { id: "city_rickshaw", at: v(147, 154), label: "রিকশায় ওঠো", vehicle: "rickshaw", setFlags: ["city_rickshaw_taken"], once: true, radius: 2 },
    { id: "city_motorcycle", at: v(153, 154), label: "মোটরবাইকে ওঠো", vehicle: "motorcycle", setFlags: ["city_motorcycle_taken"], once: true, radius: 2 },
    { id: "city_match", at: districtPosition("cricket"), label: "পাড়ার ক্রিকেট ম্যাচ খেলো", startMatch: true, setFlags: ["city_match_played"] },
    { id: "city_football", at: districtPosition("field"), label: "ফুটবল খেলো", startFootball: true, radius: 3 },
    { id: "tiffin_drawer", at: v(148, 150), label: "ড্রয়ার থেকে টিফিনের টাকা নাও", rewardCoins: 20, setFlags: ["tiffin_money"], once: true },
    { id: "fatik_mission", at: v(151, 151), label: "ফটিকের সাইকেল পৌঁছে দাও", missionStart: "bike_delivery", dialog: "bike_mission" },
    { id: "bike_delivery", at: v(150, 102), label: "সাইকেলটা পৌঁছে দাও", missionComplete: "bike_delivery", requireVehicle: "bike", rewardCoins: 35, setFlags: ["bike_delivered"], once: true },
    { id: "motu_mission", at: v(153, 150), label: "বাবুর বল উদ্ধার করো", missionStart: "ball_rescue", setFlags: ["ball_rescue_started"], dialog: "ball_mission" },
    { id: "ball_wall", at: v(150, 108), label: "দেয়াল টপকে বলের কাছে যাও", requireFlags: ["ball_rescue_started"], climb: { a: v(150, 107), b: v(150, 109) }, setFlags: ["ball_wall_crossed"], once: true },
    { id: "ball_pickup", at: v(150, 112), label: "আটকে পড়া বল কুড়াও", missionComplete: "ball_rescue", rewardCoins: 25, requireFlags: ["ball_wall_crossed"], setFlags: ["ball_rescued"], once: true },
    { id: "singara_shop", at: v(148, 270), label: "১০ কয়েনে সিঙ্গাড়া খাও", cost: 10, restoreStamina: 30, setFlags: ["ate_singara"] },
    { id: "biscuit_shop", at: v(150, 270), label: "৬ কয়েনে বিস্কুট খাও", cost: 6, restoreStamina: 18 },
    { id: "icecream_shop", at: v(152, 270), label: "৮ কয়েনে বরফ-আইসক্রিম", cost: 8, restoreStamina: 12 },
    { id: "tea_shop", at: v(154, 270), label: "৫ কয়েনে চা নাও", cost: 5, give: "tea" },
    { id: "carrom", at: v(150, 274), label: "চায়ের টংয়ে ক্যারম খেলো", startCarrom: true },
    { id: "bike_race", at: v(148, 148), label: "সাইকেল টাইম-ট্রায়াল শুরু", startRace: true },
    { id: "ferry", at: v(150, 34), label: "খেয়া নৌকায় ওঠো", startFerry: true },
    { id: "ferry_north", at: v(150, 5), label: "ওপারের ঘাট থেকে খেয়ায় ওঠো", startFerry: true },
    { id: "tea_bench", at: v(150, 272), label: "চায়ের বেঞ্চে বসে লুকাও", seat: true },
    { id: "rickshaw_hide", at: v(145, 154), label: "রিকশার পেছনে লুকাও", seat: true },
    { id: "van_hide", at: v(157, 153), label: "ভ্যানের আড়ালে লুকাও", seat: true },
  ],
  triggers: ["market", "river", "railway", "park", "cricket"].flatMap((kind) => getCityChunkGrid().filter((chunk) => chunk.kind === kind).map((chunk) => ({ id: `visit-${kind}`, rect: r(chunk.center.x - 8, chunk.center.z - 8, chunk.center.x + 8, chunk.center.z + 8), setFlags: [`visited_${kind}`] }))),
  guards: [
    { id: "headmaster_patrol", name: "হেডস্যার", kind: "sir", view: 8, fov: 105, hear: { walk: 3, run: 6, brk: 8 }, speed: 1.4, runSpeed: 3.8, boss: true, phase: "both", route: [{ at: v(143, 148), wait: 8, label: "স্কুলের গেট" }, { at: v(157, 148), wait: 8, label: "স্কুলের রাস্তা" }, { at: v(157, 157), wait: 8, label: "স্কুলের পাশ" }, { at: v(143, 157), wait: 8, label: "স্কুলের উঠান" }] },
    { id: "market_guard", name: "বাজারের দপ্তরি", kind: "shop", view: 6, fov: 90, hear: { walk: 2, run: 5, brk: 6 }, speed: 1.1, runSpeed: 3, phase: "both", route: [{ at: v(88, 27), wait: 10, label: "বাজার" }, { at: v(92, 33), wait: 12, label: "দোকানের পাশ" }] },
  ],
  spawns: { rafi: v(150, 150) },
  returnSpawn: v(150, 150),
  escapeSteps: getCityChunkGrid().filter((chunk) => ["market", "river", "railway", "park", "cricket"].includes(chunk.kind)).map((chunk) => ({ text: `${chunk.label} ঘুরে দেখো`, flags: [`visited_${chunk.kind}`], target: { ...chunk.center } })),
  returnSteps: [],
  returnTime: 0,
  returnLabel: "শহর অন্বেষণ শেষ",
  excuses: [],
  classRects: [],
  leftSchoolFlag: "city_roam",
  introDialog: "city_intro",
  dialogs: {
    city_intro: {
      speaker: "সিটি গাইড",
      text: "স্কুলের সামনে যানবাহন রাখা আছে। বাজার, নদীঘাট আর স্টেশন ঘুরে ক্রিকেট মাঠে দেখা হবে!",
    },
    bike_mission: { speaker: "ফটিক", text: "আমার সাইকেলটা গলির মাথায় পৌঁছে দে। পৌঁছালে পকেট মানি দেব!" },
    ball_mission: { speaker: "বাবু", text: "বলটা দেয়ালের ওপাশে আটকে গেছে। দেয়াল টপকে কুড়িয়ে আনতে পারবি?" },
  },
  match: { ...level1.match, opponent: "নগর ক্রিকেট ক্লাব" },
  matchSpot: districtPosition("cricket"),
  stars: ["শহর দেখা", "রাস্তা ঘোরা", "ক্রিকেট পার্ক দেখা"],
  starRule: "noSuspicion",
  coins: 0,
  unlock: "শহর অন্বেষণ",
  props: [{ kind: "bike", at: v(147, 146) }, { kind: "car", at: v(153, 146) }, { kind: "rickshaw", at: v(147, 154) }, { kind: "motorcycle", at: v(153, 154) }, { kind: "stall", at: v(150, 272) }, { kind: "van", at: v(157, 153) }],
};

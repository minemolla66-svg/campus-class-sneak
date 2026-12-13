import { r, v } from "../geometry";
import type { LevelDef, Vec2 } from "../types";
import { level1 } from "./level1";
import { cityBuildingBarriers, districtPosition } from "../city/layout";
import { getCityChunkGrid } from "../city/chunk-grid";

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
  team: ["rafi"],
  width: 300,
  height: 300,
  zones: getCityChunkGrid().map((chunk) => ({ label: chunk.label, kind: chunk.kind === "cricket" || chunk.kind === "field" ? "field" : "grass", rect: r(chunk.center.x - 30, chunk.center.z - 30, chunk.center.x + 30, chunk.center.z + 30) })),
  barriers: cityBuildingBarriers(),
  hides: [],
  noises: [],
  interactables: [
    { id: "city_bike", at: v(147, 146), label: "সাইকেলে ওঠো", vehicle: "bike", setFlags: ["bike_mounted"], once: true },
    { id: "city_car", at: v(153, 146), label: "গাড়িতে ওঠো", vehicle: "car", setFlags: ["city_car_taken"], once: true, radius: 2 },
    { id: "city_rickshaw", at: v(147, 154), label: "রিকশায় ওঠো", vehicle: "rickshaw", setFlags: ["city_rickshaw_taken"], once: true, radius: 2 },
    { id: "city_motorcycle", at: v(153, 154), label: "মোটরবাইকে ওঠো", vehicle: "motorcycle", setFlags: ["city_motorcycle_taken"], once: true, radius: 2 },
    { id: "city_match", at: districtPosition("cricket"), label: "পাড়ার ক্রিকেট ম্যাচ খেলো", startMatch: true, setFlags: ["city_match_played"] },
    { id: "city_football", at: districtPosition("field"), label: "ফুটবল খেলো", startFootball: true, radius: 3 },
  ],
  triggers: ["market", "river", "railway", "park", "cricket"].flatMap((kind) => getCityChunkGrid().filter((chunk) => chunk.kind === kind).map((chunk) => ({ id: `visit-${kind}`, rect: r(chunk.center.x - 8, chunk.center.z - 8, chunk.center.x + 8, chunk.center.z + 8), setFlags: [`visited_${kind}`] }))),
  guards: [],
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
  },
  match: { ...level1.match, opponent: "নগর ক্রিকেট ক্লাব" },
  matchSpot: districtPosition("cricket"),
  stars: ["শহর দেখা", "রাস্তা ঘোরা", "ক্রিকেট পার্ক দেখা"],
  starRule: "noSuspicion",
  coins: 0,
  unlock: "শহর অন্বেষণ",
  props: [{ kind: "bike", at: v(147, 146) }, { kind: "car", at: v(153, 146) }, { kind: "rickshaw", at: v(147, 154) }, { kind: "motorcycle", at: v(153, 154) }],
};

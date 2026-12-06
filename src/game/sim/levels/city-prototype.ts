import { r, v } from "../geometry";
import type { LevelDef, Vec2 } from "../types";
import { level1 } from "./level1";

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
  title: "কমপ্যাক্ট আধুনিক শহর",
  subtitle: "মোবাইল সিটি প্রোটোটাইপ · মুক্ত ঘোরাফেরা",
  minutes: 0,
  opponent: "নগর ক্রিকেট ক্লাব",
  newSkill: "শহরের রাস্তা, ট্রাফিক ও পথচারী",
  twist: "ছোট, মোবাইল-ফার্স্ট শহরটি ঘুরে দেখো",
  team: ["rafi"],
  width: 300,
  height: 300,
  zones: [
    { label: "পশ্চিমের আবাসিক এলাকা", kind: "grass", rect: r(0, 0, 19, 15) },
    { label: "উত্তরের শহর ব্লক", kind: "building", rect: r(25, 0, 44, 15) },
    { label: "প্রধান সিটি অ্যাভিনিউ", kind: "road", rect: r(0, 15, 44, 21) },
    { label: "উত্তর-দক্ষিণ সংযোগ সড়ক", kind: "road", rect: r(19, 0, 25, 36) },
    { label: "দক্ষিণের আবাসিক এলাকা", kind: "grass", rect: r(0, 21, 19, 36) },
    { label: "সিটি ক্রিকেট পার্ক", kind: "field", rect: r(25, 21, 44, 36) },
  ],
  barriers: CITY_BUILDINGS.map((building) => ({
    id: `collision-${building.id}`,
    rect: r(
      building.at.x - building.width / 2,
      building.at.z - building.depth / 2,
      building.at.x + building.width / 2,
      building.at.z + building.depth / 2,
    ),
    look: "high",
    blocksSight: false,
    render: false,
  })),
  hides: [],
  noises: [],
  interactables: [],
  triggers: [],
  guards: [],
  spawns: { rafi: v(150, 150) },
  returnSpawn: v(150, 150),
  escapeSteps: [],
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
      text: "এটি একটি ছোট আধুনিক শহরের মোবাইল প্রোটোটাইপ। রাস্তা, বাড়ি, স্কুল, দোকান আর ক্রিকেট পার্ক ঘুরে দেখো।",
    },
  },
  match: { ...level1.match, opponent: "নগর ক্রিকেট ক্লাব" },
  matchSpot: v(34, 29),
  stars: ["শহর দেখা", "রাস্তা ঘোরা", "ক্রিকেট পার্ক দেখা"],
  starRule: "noSuspicion",
  coins: 0,
  unlock: "শহর অন্বেষণ",
  props: [
    { kind: "tree", at: v(27, 23), scale: 0.9 },
    { kind: "tree", at: v(42, 23), scale: 0.85 },
    { kind: "tree", at: v(27, 34), scale: 1.05 },
    { kind: "tree", at: v(42, 34), scale: 0.95 },
  ],
};

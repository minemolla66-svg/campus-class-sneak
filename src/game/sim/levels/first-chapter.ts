import { r, v } from "../geometry";
import type { LevelDef } from "../types";
import { level1 } from "./level1";

const level2: LevelDef = {
  ...level1, num: 2, title: "টিফিনের ফাঁকে", subtitle: "ক্যান্টিন থেকে মাঠ", minutes: 11,
  newSkill: "ভিড়ে মেশা, টুনুর ড্রেন, চকলেট", twist: "মাথা গোনার আগে ক্লাসে ফেরো", team: ["rafi", "fatik", "tunu"],
  zones: level1.zones.map((zone) => zone.kind === "grass" ? { ...zone, kind: "canteen", label: "ক্যান্টিন" } : zone),
  guards: level1.guards.filter((guard) => guard.id !== "sir").map((guard) => guard.id === "kashem" ? Object.assign({}, guard, { id: "shihab", kind: "shihab", name: "মনিটর শিহাব", view: 5, fov: 70 } satisfies Partial<typeof guard>) : Object.assign({}, guard, { name: "মাছের দোকানদার", kind: "shop", view: 3, fov: 50 } satisfies Partial<typeof guard>)),
  hides: [...level1.hides, { id: "crowd", kind: "crowd", rect: r(2, 8.2, 9, 10) }],
  spawns: { rafi: v(5, 1.3), fatik: v(9, 1.3), tunu: v(6, 9.2) },
  interactables: [...level1.interactables.filter((item) => item.id !== "wall" && item.id !== "wall_back"),
    { id: "tunu", at: v(6, 9.2), label: "টুনুকে দলে নাও", joinChar: "tunu", setFlags: ["tunu_joined"], once: true, checkpoint: "টুনু দলে" },
    { id: "counter", at: v(9, 9.2), label: "১০ কয়েনে চকলেট", cost: 10, give: "chocolate", setFlags: ["bought_chocolate"], once: true },
    { id: "drain", at: v(17, 10), radius: 1.5, label: "টুনু ড্রেনে দড়ি ফেলবে", requireFlags: ["tunu_joined"], give: "rope", setFlags: ["drain_used", "wall_crossed", "rope_used"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, checkpoint: "ড্রেন পার", phase: "escape" },
    { id: "drain_back", at: v(17, 11.1), label: "ড্রেন দিয়ে ফিরো", setFlags: ["r_wall"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, phase: "return" }],
  escapeSteps: [ ...level1.escapeSteps.slice(0, 3), { text: "ক্যান্টিনে টুনুকে খুঁজে দলে নাও", flags: ["tunu_joined"], target: v(6, 9.2) }, { text: "টুনু ড্রেন দিয়ে যাবে, দড়ি বেয়ে ওঠো", flags: ["drain_used"], target: v(17, 10) }, ...level1.escapeSteps.slice(5) ],
  noises: [{ id: "fish_water", rect: r(7, 10.9, 11, 12), kind: "water", label: "মাছের দোকানের পানি" }],
  returnTime: 90, returnLabel: "টিফিন শেষ", match: { ...level1.match, target: 15, balls: 8, tunuDouble: true, marketEvent: true },
  coins: 120, starRule: "fastExit", stars: ["মাঠে পৌঁছানো", "ম্যাচ জেতা", "টিফিনের আগে বের হওয়া"], unlock: "টুনু",
  dialogs: { ...level1.dialogs, d1: { speaker: "fatik", text: "টুনুকে নিতে হবে। সে ড্রেন দিয়ে যেতে পারে।", choices: [{ label: "শিহাব দেখছে", next: "d2a" }, { label: "টুনু কোথায়?", next: "d2b" }] }, d2a: { speaker: "fatik", text: "ভিড়ে মিশে যাও। চকলেট দিলে শিহাব খাতা ভুলে যাবে।" }, d2b: { speaker: "fatik", text: "টুনু ক্যান্টিনের লাইনে। ব্যাগটা নিয়ে আগে বের হই।" } },
};

const level3: LevelDef = {
  ...level1, num: 3, title: "দারোয়ানের দুপুরের ঘুম", subtitle: "অফিস থেকে মাঠ", minutes: 10, team: ["rafi", "fatik", "tunu"],
  newSkill: "পেটব্যথার অভিনয়, চাবি, গেট", twist: "রিকশাওয়ালার প্রশ্নের ঠিক উত্তর দাও", excuses: ["stomach", "bathroom"],
  zones: level1.zones.map((zone) => zone.kind === "corridor" ? { ...zone, kind: "office", label: "অফিস" } : zone),
  guards: [ ...level1.guards.filter((guard) => guard.id === "kashem").map((guard) => Object.assign({}, guard, { route: [{ at: v(9, 6), wait: 20, label: "অফিসে" }, { at: v(1, 6), wait: 30, label: "চা আনতে", away: true }] })), { id: "darwan", name: "হাশেম ভাই", kind: "darwan", sleeper: true, sleepAt: v(18.5, 9.5), view: 7, fov: 100, hear: { walk: 2, run: 5, brk: 6 }, speed: 1.5, runSpeed: 5, route: [{ at: v(18.5, 9.5), wait: 999, label: "দুপুরের ঘুম" }] } ],
  interactables: [...level1.interactables.filter((item) => item.id !== "wall" && item.id !== "wall_back"), { id: "key", at: v(18, 9.2), label: "পা টিপে চাবি নাও", give: "key", setFlags: ["key_taken"], once: true }, { id: "gate", at: v(17, 10.3), radius: 1.5, label: "চাবি দিয়ে গেট খোলো", requireItem: "key", setFlags: ["gate_opened", "wall_crossed"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, checkpoint: "গেট পার", phase: "escape" }, { id: "rickshaw", at: v(14, 11.7), label: "রিকশাওয়ালার সঙ্গে কথা", setFlags: ["rickshaw_taken"], dialog: "rickshaw", once: true }, { id: "gate_back", at: v(17, 11.1), label: "খোলা গেট দিয়ে ফেরো", setFlags: ["r_wall"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, phase: "return" }],
  escapeSteps: [...level1.escapeSteps.slice(0, 3), { text: "দারোয়ানের কাছে দৌড়াবে না — চাবি নাও", flags: ["key_taken"], target: v(18, 9.2) }, { text: "চাবি দিয়ে গেট খুলে বের হও", flags: ["gate_opened"], target: v(17, 10.3) }, { text: "রিকশাওয়ালা মামার সঙ্গে কথা বলো", flags: ["rickshaw_taken"], target: v(14, 11.7) }, ...level1.escapeSteps.slice(5)],
  dialogs: { ...level1.dialogs, d1: { speaker: "fatik", text: "দারোয়ান দুপুর একটায় ঘুমায়। আগে পেটব্যথার অভিনয় করে অফিসে যাই।", choices: [{ label: "তাহলে গেট দিয়েই?", next: "d2a" }, { label: "চাবি কোথায়?", next: "d2b" }] }, d2a: { speaker: "fatik", text: "হ্যাঁ, কিন্তু চাবি লাগবে। ঘুমন্ত হাশেম ভাইয়ের কাছে দৌড়াবি না।" }, d2b: { speaker: "fatik", text: "চাবি দারোয়ানের পাশে। পা টিপে টিপে নাও।" }, rickshaw: { speaker: "রিকশাওয়ালা", text: "কোথায় যাবে? স্কুল থেকে?", choices: [{ label: "মাঠে মামা, আজ ছুটি", toast: "মামা বললেন: ওঠো, মাঠে নামিয়ে দিই!" }, { label: "হ্যাঁ, পালাইছি", restoreCheckpoint: true, toast: "মামা স্কুলে ফিরিয়ে দিলেন!" }] } },
  coins: 150, starRule: "sleeperCalm", stars: ["মাঠে পৌঁছানো", "ম্যাচ জেতা", "দারোয়ানের ঘুম অটুট"], unlock: "দড়ি", match: { ...level1.match, target: 20, balls: 10, fatherCallBall: 4, bowlingDefend: { balls: 4, maxRuns: 5 } },
};

const level4: LevelDef = {
  ...level1, num: 4, title: "হেডস্যারের প্রথম টহল", subtitle: "চার বন্ধু, এক পালানো", minutes: 12, team: ["rafi", "tunu", "motu", "nira"],
  newSkill: "দলের কাজ, স্টোররুম, স্যারের টহল", twist: "স্যার মাঠের ধারে স্কুল ব্যাজ খুঁজে পান", controlSwitch: true,
  guards: level1.guards.filter((guard) => guard.id !== "sir").map((guard) => guard.id === "kashem" ? Object.assign({}, guard, { id: "jabbar", kind: "jabbar", name: "জব্বার স্যার", boss: true, view: 8, fov: 110, speed: 1.7, runSpeed: 4.5, detours: [v(6, 6), v(19, 9)] } satisfies Partial<typeof guard>) : Object.assign({}, guard, { kind: "moto", name: "স্যারের গলির টহল", view: 10, fov: 120 } satisfies Partial<typeof guard>)),
  spawns: { rafi: v(5, 1.3), tunu: v(9, 1.3), motu: v(16, 1.3), nira: v(21, 1.3) },
  interactables: [...level1.interactables, { id: "tunu_out", at: v(9, 1.3), label: "টুনুকে পানি আনতে পাঠাও", setFlags: ["tunu_out"], joinChar: "tunu", once: true }, { id: "motu_out", at: v(16, 1.3), label: "বাবুকে ল্যাবের অজুহাত দাও", setFlags: ["motu_out"], joinChar: "motu", once: true }, { id: "nira_out", at: v(21, 1.3), label: "নীরাকে লাইব্রেরি পাঠাও", setFlags: ["nira_out"], joinChar: "nira", once: true }, { id: "store", at: v(5, 7), label: "বাবু স্টোররুম খুলবে", requireFlags: ["motu_out", "tunu_out", "nira_out"], setFlags: ["storeroom_used", "team_joined"], checkpoint: "চার বন্ধু একসঙ্গে", once: true }],
  escapeSteps: [level1.escapeSteps[0] ?? { text: "ব্যাগ নাও", flags: ["has_bag"] }, { text: "টুনুকে আলাদা অজুহাত দাও", flags: ["tunu_out"], target: v(9, 1.3) }, { text: "বাবুকে ল্যাবের অজুহাত দাও", flags: ["motu_out"], target: v(16, 1.3) }, { text: "নীরাকে লাইব্রেরি পাঠাও", flags: ["nira_out"], target: v(21, 1.3) }, ...level1.escapeSteps.slice(1, 3), { text: "স্টোররুমে দলকে একত্র করো", flags: ["team_joined"], target: v(5, 7) }, ...level1.escapeSteps.slice(3)],
  coins: 200, opponent: "মোড়ের বাঘ", starRule: "noCatch", stars: ["মাঠে পৌঁছানো", "ম্যাচ জেতা", "চারজনই পালানো"], unlock: "মোটা বাবু ও নীরা", match: { ...level1.match, opponent: "মোড়ের বাঘ", target: 25, balls: 12, switchBatsman: true, sirComingBall: 6 },
  dialogs: { ...level1.dialogs, d1: { speaker: "nira", text: "আজ হেডস্যার নিজে টহল দেবেন। চারজনকে আলাদা অজুহাতে বের করতে হবে।", choices: [{ label: "পরিকল্পনা কী?", next: "d2a" }, { label: "আজ বাদ?", next: "d2b" }] }, d2a: { speaker: "nira", text: "আমি ম্যাপ দেখব, বাবু স্টোররুম খুলবে। আগে সবাইকে অজুহাত দাও।" }, d2b: { speaker: "motu", text: "মোড়ের বাঘ এসেছে। চারজন মিলে পালালে স্যার কিছুই বুঝবেন না!" } },
};

const level5: LevelDef = {
  ...level1, num: 5, title: "উঁচু দেয়াল", subtitle: "তিন রাস্তার এক অভিযান", minutes: 10, team: ["rafi", "tunu", "motu", "nira"],
  newSkill: "দড়ি, ছাদ ও নির্মাণাধীন ভবন", twist: "বৃষ্টিতে মাঠ ভেজা", rainFlag: "rain_started",
  zones: level1.zones.map((zone) => zone.kind === "corridor" ? { ...zone, kind: "lab", label: "ল্যাব" } : zone),
  barriers: level1.barriers.map((barrier) => barrier.look === "low" ? { ...barrier, look: "high" } : barrier),
  interactables: [...level1.interactables.filter((item) => item.id !== "wall"), { id: "rope", at: v(7, 6), label: "ল্যাব থেকে দড়ি নাও", give: "rope", setFlags: ["rope_taken"], checkpoint: "দড়ি পাওয়া", once: true }, { id: "route_wall", at: v(17, 10), label: "দড়ি দিয়ে দেয়াল পার", requireItem: "rope", setFlags: ["route_chosen", "wall_crossed", "rain_started"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, checkpoint: "দেয়ালের রাস্তা", phase: "escape" }, { id: "route_roof", at: v(20, 9.5), label: "ছাদের কিনারা দিয়ে যাও", requireFlags: ["rope_taken"], setFlags: ["route_chosen", "route_roof", "wall_crossed", "rain_started"], teleport: v(22.8, 11.8), checkpoint: "ছাদের রাস্তা", phase: "escape", once: true }, { id: "route_building", at: v(3, 9.5), label: "নির্মাণাধীন ভবন দিয়ে যাও", requireFlags: ["rope_taken"], setFlags: ["route_chosen", "wall_crossed", "rain_started"], teleport: v(3, 11.7), checkpoint: "ভবনের রাস্তা", phase: "escape", once: true }, { id: "umbrella", at: v(21, 12), label: "ছাতা নাও", give: "umbrella", setFlags: ["umbrella_taken"], once: true }],
  escapeSteps: [...level1.escapeSteps.slice(0, 3), { text: "ল্যাব থেকে দড়ি নাও", flags: ["rope_taken"], target: v(7, 6) }, { text: "ছাদ, দেয়াল বা ভবনের রাস্তা বাছো", flags: ["route_chosen"], target: v(20, 9.5) }, ...level1.escapeSteps.slice(5)],
  noises: [{ id: "mud", rect: r(6, 11, 16, 12.3), kind: "water", label: "কাদা" }],
  coins: 200, opponent: "মোড়ের বাঘ", starRule: "roofRoute", stars: ["মাঠে পৌঁছানো", "ম্যাচ জেতা", "ছাদের রাস্তা"], unlock: "ছাতা", match: { ...level1.match, opponent: "মোড়ের বাঘ", target: 25, balls: 10, wet: true, switchBatsman: true },
  dialogs: { ...level1.dialogs, d1: { speaker: "nira", text: "রাতারাতি দেয়াল উঁচু! ল্যাবে দড়ি আছে। তিনটা রাস্তা বেছে নিতে পারো।", choices: [{ label: "ছাদের রাস্তা?", next: "d2a" }, { label: "ভবন দিয়ে?", next: "d2b" }] }, d2a: { speaker: "nira", text: "ডান দিকের ছাদ দ্রুত, কিন্তু খোলা। স্যারের লুঙ্গি ছুঁবে না!" }, d2b: { speaker: "motu", text: "বাঁ দিকের ভবনে লুকানো সহজ। ইট ফেলবে না, শব্দ হবে।" } },
};

export const FIRST_LEVELS: ReadonlyArray<LevelDef> = [level1, level2, level3, level4, level5];

export function getLevel(num: number): LevelDef {
  return FIRST_LEVELS.find((level) => level.num === num) ?? level1;
}
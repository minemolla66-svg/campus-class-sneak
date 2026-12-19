import { r, v } from "../geometry";
import type { HideSpot, LevelDef, Prop } from "../types";
import { hwall } from "./helpers";
import { level1 } from "./level1";
import { CITY_PROTOTYPE } from "./city-prototype";
import { expandCampus } from "./campus";

const corridorPillars = [5, 11, 17, 23];
const corridorPillarHides: Array<HideSpot> = corridorPillars.map((x, index) => ({
  id: `pillar-${index}`,
  kind: "pillar",
  rect: r(x - 0.6, 5.2, x + 0.6, 7.4),
}));
const corridorPillarProps: Array<Prop> = corridorPillars.map((x) => ({ kind: "pillar", at: v(x, 6) }));

const level2: LevelDef = {
  ...level1, num: 2, title: "টিফিনের ফাঁকে", subtitle: "দোতলার করিডোর থেকে মাঠ", minutes: 11,
  newSkill: "করিডোর-সিঁড়ি, আয়া-পিওন, টুনুর ড্রেন", twist: "মাথা গোনার আগে ক্লাসে ফেরো", team: ["rafi", "fatik", "tunu"],
  width: 30, height: 18,
  zones: [
    { label: "ক্লাস ও মনিটরের ঘর", kind: "class", rect: r(0, 0, 30, 4.5) },
    { label: "সায়েন্স ল্যাব ও দোতলার করিডোর", kind: "lab", rect: r(0, 4.5, 30, 8) },
    { label: "সিঁড়ি ও ক্যান্টিনের পথ", kind: "canteen", rect: r(0, 8, 30, 10.5) },
    { label: "পেছনের গলি", kind: "road", rect: r(0, 10.5, 30, 12.5) },
    { label: "ক্রিকেট মাঠ", kind: "field", rect: r(0, 12.5, 30, 18) },
  ],
  barriers: [
    ...level1.barriers.filter((barrier) => barrier.look === "high" || barrier.look === "door" || barrier.look === "bench"),
    ...hwall("second-floor-rail", 8, 0, 30, [[12, 14], [22, 24]], "wall"),
    ...hwall("stairwell-wall", 10.5, 0, 30, [[22, 24]], "high"),
    ...hwall("school-fence", 12.5, 0, 30, [[22, 24]], "fence", false),
  ],
  guards: level1.guards.filter((guard) => guard.id === "kashem" || guard.id === "aunty").map((guard) => guard.id === "kashem"
    ? Object.assign({}, guard, { id: "headmaster", kind: "jabbar", boss: true, name: "প্রধান শিক্ষক", view: 6, fov: 75, route: [{ at: v(18, 6), wait: 12, label: "দোতলার বারান্দা", look: v(13, 8) }, { at: v(13, 8), wait: 8, label: "সিঁড়ি দেখা", look: v(13, 9.5) }, { at: v(2, 6), wait: 18, label: "করিডোর টহল" }] } satisfies Partial<typeof guard>)
    : Object.assign({}, guard, { id: "aya", name: "আয়া রহিমা", route: [{ at: v(5, 6.5), wait: 18, label: "ক্লাসের সামনে", look: v(5, 3) }, { at: v(22, 6.5), wait: 16, label: "করিডোরে হাঁটা", look: v(22, 8) }] } satisfies Partial<typeof guard>)),
  hides: [...level1.hides, { id: "crowd", kind: "crowd", rect: r(2, 8.2, 9, 10) }, ...corridorPillarHides],
  spawns: { rafi: v(5, 1.3), fatik: v(9, 1.3), tunu: v(6, 9.2) },
  interactables: [...level1.interactables.filter((item) => item.id !== "wall" && item.id !== "wall_back" && item.id !== "bag"),
    { id: "bag", at: v(5.55, 1.8), label: "ব্যাগ গুছিয়ে নাও", give: "bag", setFlags: ["has_bag"], once: true },
    { id: "lab_window", at: v(23, 7.8), label: "পেছনের ল্যাবের জানালা টপকে পালাও", setFlags: ["lab_window_used", "wall_crossed"], climb: { a: v(23, 7.5), b: v(23, 11) }, phase: "escape", once: true, checkpoint: "ল্যাবের জানালা" },
    { id: "stairs", at: v(13, 7.8), label: "সিঁড়ি দিয়ে দোতলা থেকে নামো", setFlags: ["stairs_used"], climb: { a: v(13, 7.8), b: v(13, 9) }, phase: "escape", once: true },
    { id: "stairs_back", at: v(13, 9), label: "সিঁড়ি দিয়ে করিডোরে ওঠো", setFlags: ["r_corr"], climb: { a: v(13, 7.8), b: v(13, 9) }, phase: "return" },
    { id: "tunu", at: v(6, 9.2), label: "টুনুকে দলে নাও", joinChar: "tunu", setFlags: ["tunu_joined"], once: true, checkpoint: "টুনু দলে" },
    { id: "counter", at: v(9, 9.2), label: "১০ কয়েনে চকলেট", cost: 10, give: "chocolate", setFlags: ["bought_chocolate"], once: true },
    { id: "drain", at: v(17, 10), radius: 1.5, label: "টুনু ড্রেনে দড়ি ফেলবে", requireFlags: ["tunu_joined"], give: "rope", setFlags: ["drain_used", "wall_crossed", "rope_used"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, checkpoint: "ড্রেন পার", phase: "escape" },
    { id: "drain_back", at: v(17, 11.1), label: "ড্রেন দিয়ে ফিরো", setFlags: ["r_wall"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, phase: "return" }],
  escapeSteps: [ ...level1.escapeSteps.slice(0, 3), { text: "পেছনের সায়েন্স ল্যাবের জানালা টপকে বের হও", flags: ["lab_window_used"], target: v(23, 7.8) }, { text: "ক্যান্টিনে টুনুকে খুঁজে দলে নাও", flags: ["tunu_joined"], target: v(6, 9.2) }, { text: "টুনু ড্রেন দিয়ে যাবে, দড়ি বেয়ে ওঠো", flags: ["drain_used"], target: v(17, 10) }, ...level1.escapeSteps.slice(5) ],
  noises: [{ id: "fish_water", rect: r(7, 10.9, 11, 12), kind: "water", label: "মাছের দোকানের পানি" }],
  returnTime: 90, returnLabel: "টিফিন শেষ", match: { ...level1.match, target: 15, balls: 8, tunuDouble: true, marketEvent: true },
  coins: 120, starRule: "fastExit", stars: ["মাঠে পৌঁছানো", "ম্যাচ জেতা", "টিফিনের আগে বের হওয়া"], unlock: "টুনু",
  props: [{ kind: "ladder", at: v(13, 7.8) }, { kind: "stall", at: v(9, 9.2) }, { kind: "counter", at: v(10.5, 9.2) }, { kind: "bricks", at: v(17, 10) }, { kind: "glass-cabinet", at: v(22.5, 6) },
    ...corridorPillarProps, { kind: "notice-board", at: v(4, 5.2) }],
  dialogs: { ...level1.dialogs, d1: { speaker: "fatik", text: "দোতলার করিডোরে আয়া আর পিওন টহল দিচ্ছে। সিঁড়ি দিয়ে নেমে টুনুকে নিতে হবে।", choices: [{ label: "পিওন দেখছে", next: "d2a" }, { label: "টুনু কোথায়?", next: "d2b" }] }, d2a: { speaker: "fatik", text: "সিঁড়ির আড়ালে থামো। ভিড়ের মধ্যে হাঁটো, দৌড়ালে শব্দ হবে।" }, d2b: { speaker: "fatik", text: "টুনু ক্যান্টিনের লাইনে। আগে সিঁড়ি দিয়ে নিচে নামি।" } },
};

const level3: LevelDef = {
  ...level1, num: 3, title: "দারোয়ানের দুপুরের ঘুম", subtitle: "সাইকেল গ্যারেজ থেকে মাঠ", minutes: 10, team: ["rafi", "fatik", "tunu"],
  newSkill: "CCTV এড়ানো, সাইকেল গ্যারেজ, চাবি ও গেট", twist: "রিকশাওয়ালার প্রশ্নের ঠিক উত্তর দাও", excuses: ["stomach", "bathroom"],
  width: 30, height: 20,
  zones: [
    { label: "ক্লাসরুম", kind: "class", rect: r(0, 0, 24, 4.5) },
    { label: "লাইব্রেরি ও বারান্দা", kind: "building", rect: r(0, 4.5, 24, 8) },
    { label: "লাইব্রেরিয়ানের নজর এড়ানোর করিডোর", kind: "corridor", rect: r(0, 8, 24, 10.5) },
    { label: "প্রধান গেট", kind: "gate", rect: r(0, 10.5, 24, 12.5) },
    { label: "সাইকেল গ্যারেজ", kind: "grass", rect: r(24, 4.5, 30, 10.5) },
    { label: "স্কুলের উঠান", kind: "grass", rect: r(24, 10.5, 30, 12.5) },
    { label: "ক্রিকেট মাঠ", kind: "field", rect: r(0, 12.5, 30, 20) },
  ],
  barriers: [
    ...level1.barriers.filter((barrier) => barrier.look === "high" || barrier.look === "door" || barrier.look === "bench"),
    ...hwall("yard-boundary", 10.5, 0, 30, [[22, 24]], "high"),
    ...hwall("yard-fence", 12.5, 0, 30, [[22, 24]], "fence", false),
  ],
  guards: [ ...level1.guards.filter((guard) => guard.id === "kashem").map((guard) => Object.assign({}, guard, { route: [{ at: v(9, 6), wait: 20, label: "অফিসে" }, { at: v(1, 6), wait: 30, label: "চা আনতে", away: true }] })), { id: "darwan", name: "হাশেম ভাই", kind: "darwan", sleeper: true, sleepAt: v(18.5, 9.5), view: 7, fov: 100, hear: { walk: 2, run: 5, brk: 6 }, speed: 1.5, runSpeed: 5, route: [{ at: v(18.5, 9.5), wait: 999, label: "দুপুরের ঘুম" }] }, { id: "librarian", name: "লাইব্রেরিয়ান", kind: "shop", view: 6, fov: 85, hear: { walk: 2, run: 4, brk: 5 }, speed: 1, runSpeed: 2.8, route: [{ at: v(5, 6), wait: 12, label: "লাইব্রেরির তাক" }, { at: v(20, 6), wait: 10, label: "বারান্দা" }] }, { id: "camera_garage", name: "গ্যারেজের CCTV", kind: "cctv", watcher: true, view: 8, fov: 70, hear: { walk: 0, run: 0, brk: 0 }, speed: 0, runSpeed: 0, route: [{ at: v(27, 7), wait: 999, label: "গ্যারেজ ক্যামেরা", look: v(23, 8) }] }, { id: "camera_yard", name: "উঠানের CCTV", kind: "cctv", watcher: true, view: 8, fov: 80, hear: { walk: 0, run: 0, brk: 0 }, speed: 0, runSpeed: 0, route: [{ at: v(19, 7), wait: 999, label: "উঠানের ক্যামেরা", look: v(18, 9.5) }] } ],
  interactables: [...level1.interactables.filter((item) => item.id !== "wall" && item.id !== "wall_back"), { id: "library_stairs", at: v(23, 10.3), label: "পেছনের সিঁড়ি দিয়ে নেমে পালাও", setFlags: ["library_stairs_used", "wall_crossed"], climb: { a: v(23, 9.9), b: v(23, 11.1) }, checkpoint: "পেছনের সিঁড়ি", phase: "escape", once: true }, { id: "key", at: v(18, 9.2), label: "পা টিপে চাবি নাও", give: "key", setFlags: ["key_taken"], once: true }, { id: "gate", at: v(17, 10.3), radius: 1.5, label: "চাবি দিয়ে গেট খোলো", requireItem: "key", setFlags: ["gate_opened", "wall_crossed"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, checkpoint: "গেট পার", phase: "escape" }, { id: "rickshaw", at: v(14, 11.7), label: "রিকশাওয়ালার সঙ্গে কথা", setFlags: ["rickshaw_taken"], dialog: "rickshaw", once: true }, { id: "gate_back", at: v(17, 11.1), label: "খোলা গেট দিয়ে ফেরো", setFlags: ["r_wall"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, phase: "return" }, { id: "garage_bike", at: v(26.5, 9), label: "গ্যারেজের সাইকেল চালাও", vehicle: "bike", setFlags: ["bike_mounted"], once: true }],
  escapeSteps: [...level1.escapeSteps.slice(0, 3), { text: "লাইব্রেরিয়ানের নজর এড়িয়ে পেছনের সিঁড়ি দিয়ে নামো", flags: ["library_stairs_used"], target: v(23, 10.3) }, { text: "রিকশাওয়ালা মামার সঙ্গে কথা বলো", flags: ["rickshaw_taken"], target: v(14, 11.7) }, ...level1.escapeSteps.slice(5)],
  dialogs: { ...level1.dialogs, d1: { speaker: "fatik", text: "দারোয়ান দুপুর একটায় ঘুমায়। আগে পেটব্যথার অভিনয় করে অফিসে যাই।", choices: [{ label: "তাহলে গেট দিয়েই?", next: "d2a" }, { label: "চাবি কোথায়?", next: "d2b" }] }, d2a: { speaker: "fatik", text: "হ্যাঁ, কিন্তু চাবি লাগবে। ঘুমন্ত হাশেম ভাইয়ের কাছে দৌড়াবি না।" }, d2b: { speaker: "fatik", text: "চাবি দারোয়ানের পাশে। পা টিপে টিপে নাও।" }, rickshaw: { speaker: "রিকশাওয়ালা", text: "কোথায় যাবে? স্কুল থেকে?", choices: [{ label: "মাঠে মামা, আজ ছুটি", toast: "মামা বললেন: ওঠো, মাঠে নামিয়ে দিই!" }, { label: "হ্যাঁ, পালাইছি", restoreCheckpoint: true, toast: "মামা স্কুলে ফিরিয়ে দিলেন!" }] } },
  coins: 150, starRule: "sleeperCalm", stars: ["মাঠে পৌঁছানো", "ম্যাচ জেতা", "দারোয়ানের ঘুম অটুট"], unlock: "দড়ি", match: { ...level1.match, target: 20, balls: 10, fatherCallBall: 4, bowlingDefend: { balls: 4, maxRuns: 5 } },
  props: [{ kind: "rickshaw", at: v(14, 11.7) }, { kind: "van", at: v(25, 9) }, { kind: "bike", at: v(26.5, 9) }, { kind: "house", at: v(4, 9.5) }, { kind: "tree", at: v(25, 15) }, { kind: "bookshelf", at: v(4, 5.5) }, { kind: "bookshelf", at: v(10, 5.5) },
    { kind: "lab-table", at: v(5, 6) }, { kind: "lab-table", at: v(10, 6) },
    { kind: "glass-cabinet", at: v(3, 5.7) }, { kind: "skeleton", at: v(16, 5.9) },
    { kind: "beaker", at: v(5.2, 5.3) }, { kind: "beaker", at: v(10.2, 5.3) }],
};

const level4: LevelDef = {
  ...level1, num: 4, title: "হেডস্যারের প্রথম টহল", subtitle: "চার বন্ধু, এক পালানো", minutes: 12, team: ["rafi", "tunu", "motu", "nira"],
  newSkill: "দলের কাজ, স্টোররুম, স্যারের টহল", twist: "স্যার মাঠের ধারে স্কুল ব্যাজ খুঁজে পান", controlSwitch: true,
  width: 32, height: 20,
  zones: [
    { label: "কমন রুম", kind: "class", rect: r(0, 0, 24, 4.5) },
    { label: "হেডস্যারের করিডোর", kind: "corridor", rect: r(0, 4.5, 24, 8) },
    { label: "ব্যাকইয়ার্ড ও স্টোররুম", kind: "store", rect: r(0, 8, 24, 10.5) },
    { label: "গেটের সামনে", kind: "gate", rect: r(0, 10.5, 24, 12.5) },
    { label: "প্রধান গেট", kind: "gate", rect: r(21, 8, 32, 12.5) },
    { label: "পাড়ার রাস্তা", kind: "road", rect: r(0, 12.5, 32, 20) },
  ],
  barriers: [
    ...level1.barriers.filter((barrier) => barrier.look !== "low" && barrier.look !== "fence"),
    ...hwall("main-gate-wall", 10.5, 0, 32, [[4, 6], [21, 23]], "high"),
    { id: "main-gate", rect: r(21, 10.32, 23, 10.68), look: "gate", blocksSight: true, openFlag: "main_gate_open" },
  ],
  guards: [...level1.guards.filter((guard) => guard.id !== "sir").map((guard) => guard.id === "kashem" ? Object.assign({}, guard, { id: "jabbar", kind: "jabbar", name: "জব্বার স্যার", boss: true, view: 8, fov: 110, speed: 1.7, runSpeed: 4.5, detours: [v(6, 6), v(19, 9)] } satisfies Partial<typeof guard>) : Object.assign({}, guard, { kind: "moto", name: "স্যারের গলির টহল", view: 10, fov: 120 } satisfies Partial<typeof guard>)), { id: "gate_keeper", name: "প্রধান গেটের দারোয়ান", kind: "darwan", view: 7, fov: 90, hear: { walk: 2, run: 5, brk: 6 }, speed: 1.2, runSpeed: 3, route: [{ at: v(24, 9.2), wait: 12, label: "গেট পাহারা", look: v(20, 9) }, { at: v(28, 9.2), wait: 14, label: "গেটের পাশ" }] }],
  spawns: { rafi: v(5, 1.3), tunu: v(9, 1.3), motu: v(16, 1.3), nira: v(21, 1.3) },
  interactables: [...level1.interactables.filter((item) => item.id !== "wall" && item.id !== "wall_back"), { id: "tunu_out", at: v(9, 1.3), label: "টুনুকে পানি আনতে পাঠাও", setFlags: ["tunu_out"], joinChar: "tunu", once: true }, { id: "motu_out", at: v(16, 1.3), label: "বাবুকে ল্যাবের অজুহাত দাও", setFlags: ["motu_out"], joinChar: "motu", once: true }, { id: "nira_out", at: v(21, 1.3), label: "নীরাকে লাইব্রেরি পাঠাও", setFlags: ["nira_out"], joinChar: "nira", once: true }, { id: "store", at: v(5, 7), label: "বাবু স্টোররুম খুলবে", requireFlags: ["motu_out", "tunu_out", "nira_out"], setFlags: ["storeroom_used", "team_joined"], checkpoint: "চার বন্ধু একসঙ্গে", once: true }, { id: "broken_wall", at: v(5, 10.3), label: "ভাঙা প্রাচীর টপকে ব্যাকইয়ার্ড দিয়ে পালাও", setFlags: ["broken_wall_crossed", "wall_crossed"], climb: { a: v(5, 9.9), b: v(5, 11.1) }, checkpoint: "ভাঙা প্রাচীর", phase: "escape", once: true }, { id: "gate_key", at: v(18, 9.2), label: "দারোয়ানের কাছ থেকে গেটের চাবি নাও", give: "key", setFlags: ["gate_key_taken"], once: true }, { id: "main_gate_unlock", at: v(22, 10.5), radius: 1.5, label: "চাবি দিয়ে প্রধান গেট খোলো", requireItem: "key", setFlags: ["main_gate_open", "wall_crossed"], climb: { a: v(22, 9.9), b: v(22, 11.1) }, checkpoint: "প্রধান গেট পার", phase: "escape" }, { id: "main_gate_return", at: v(22, 11.1), label: "প্রধান গেট দিয়ে স্কুলে ফেরো", setFlags: ["r_wall"], climb: { a: v(22, 9.9), b: v(22, 11.1) }, phase: "return" }],
  escapeSteps: [level1.escapeSteps[0] ?? { text: "ব্যাগ নাও", flags: ["has_bag"] }, { text: "টুনুকে আলাদা অজুহাত দাও", flags: ["tunu_out"], target: v(9, 1.3) }, { text: "বাবুকে ল্যাবের অজুহাত দাও", flags: ["motu_out"], target: v(16, 1.3) }, { text: "নীরাকে লাইব্রেরি পাঠাও", flags: ["nira_out"], target: v(21, 1.3) }, ...level1.escapeSteps.slice(1, 3), { text: "স্টোররুমে দলকে একত্র করো", flags: ["team_joined"], target: v(5, 7) }, { text: "ব্যাকইয়ার্ডের ভাঙা প্রাচীর টপকে বের হও", flags: ["broken_wall_crossed"], target: v(5, 10.3) }, ...level1.escapeSteps.slice(5)],
  coins: 200, opponent: "মোড়ের বাঘ", starRule: "noCatch", stars: ["মাঠে পৌঁছানো", "ম্যাচ জেতা", "চারজনই পালানো"], unlock: "মোটা বাবু ও নীরা", match: { ...level1.match, opponent: "মোড়ের বাঘ", target: 25, balls: 12, switchBatsman: true, sirComingBall: 6 },
  props: [{ kind: "stall", at: v(27, 8.5) }, { kind: "counter", at: v(29, 8.5) }, { kind: "van", at: v(25, 13) }, { kind: "house", at: v(4, 17) }, { kind: "bricks", at: v(5, 10.5) },
    { kind: "bike-shed", at: v(28, 8.2), scale: 1.25 }, { kind: "bike", at: v(27, 9) }, { kind: "bike", at: v(29, 9) },
    { kind: "bricks", at: v(18, 9.2) }],
  dialogs: { ...level1.dialogs, d1: { speaker: "nira", text: "আজ হেডস্যার নিজে টহল দেবেন। চারজনকে আলাদা অজুহাতে বের করতে হবে।", choices: [{ label: "পরিকল্পনা কী?", next: "d2a" }, { label: "আজ বাদ?", next: "d2b" }] }, d2a: { speaker: "nira", text: "আমি ম্যাপ দেখব, বাবু স্টোররুম খুলবে। আগে সবাইকে অজুহাত দাও।" }, d2b: { speaker: "motu", text: "মোড়ের বাঘ এসেছে। চারজন মিলে পালালে স্যার কিছুই বুঝবেন না!" } },
};

const level5: LevelDef = {
  ...level1, num: 5, title: "মহা ফাইনাল: পাড়া বনাম স্কুল", subtitle: "শেষ ওভারে ১০ রান", minutes: 10, team: ["rafi", "tunu", "motu", "nira"],
  newSkill: "দড়ি, ছাদ ও নির্মাণাধীন ভবন", twist: "বৃষ্টিতে মাঠ ভেজা", rainFlag: "rain_started",
  width: 64, height: 48,
  zones: [
    { label: "ল্যাব ও ক্লাসরুম", kind: "lab", rect: r(0, 0, 24, 4.5) },
    { label: "নির্মাণাধীন স্কুল", kind: "building", rect: r(0, 4.5, 24, 8) },
    { label: "পাড়ার অলিগলি", kind: "alley", rect: r(0, 8, 24, 10.5) },
    { label: "কাদা ভরা রাস্তা", kind: "mud", rect: r(0, 10.5, 24, 12.5) },
    { label: "ক্রিকেট মাঠের পশ্চিম প্রান্ত", kind: "field", rect: r(0, 12.5, 24, 20) },
    { label: "চায়ের দোকান ও বাজার", kind: "market", rect: r(24, 5, 64, 15) },
    { label: "মহল্লার উত্তর গলি", kind: "road", rect: r(24, 0, 64, 5) },
    { label: "মহল্লার সংযোগ সড়ক", kind: "road", rect: r(24, 15, 64, 23) },
    { label: "পশ্চিম পাড়ার বাড়ি", kind: "grass", rect: r(0, 20, 24, 48) },
    { label: "বড় ক্রিকেট মাঠ", kind: "field", rect: r(24, 23, 64, 48) },
  ],
  barriers: [
    ...level1.barriers.filter((barrier) => barrier.look !== "low" && barrier.look !== "fence"),
    ...hwall("neighborhood-wall", 10.5, 0, 64, [[21, 23]], "high"),
    { id: "final-main-gate", rect: r(21, 10.32, 23, 10.68), look: "gate", blocksSight: true, openFlag: "final_gate_open" },
    ...hwall("neighborhood-fence", 12.5, 0, 64, [[0, 4], [22, 24]], "fence", false),
  ],
  interactables: [...level1.interactables.filter((item) => item.id !== "wall").map((item) => item.id === "match" ? Object.assign({}, item, { at: v(42, 32) }) : item), { id: "rope", at: v(7, 6), label: "ল্যাব থেকে দড়ি নাও", give: "rope", setFlags: ["rope_taken"], checkpoint: "দড়ি পাওয়া", once: true }, { id: "route_wall", at: v(17, 10), label: "দড়ি দিয়ে দেয়াল পার", requireItem: "rope", setFlags: ["route_chosen", "wall_crossed", "rain_started"], climb: { a: v(17, 9.9), b: v(17, 11.1) }, checkpoint: "দেয়ালের রাস্তা", phase: "escape" }, { id: "route_roof", at: v(20, 9.5), label: "ছাদের কিনারা দিয়ে যাও", requireFlags: ["rope_taken"], setFlags: ["route_chosen", "route_roof", "wall_crossed", "rain_started"], teleport: v(22.8, 11.8), checkpoint: "ছাদের রাস্তা", phase: "escape", once: true }, { id: "route_building", at: v(3, 9.5), label: "নির্মাণাধীন ভবন দিয়ে যাও", requireFlags: ["rope_taken"], setFlags: ["route_chosen", "wall_crossed", "rain_started"], teleport: v(3, 11.7), checkpoint: "ভবনের রাস্তা", phase: "escape", once: true }, { id: "tea_for_keeper", at: v(22, 10.5), label: "চা দিয়ে দারোয়ানকে ভুলিয়ে গেট পার হও", requireItem: "tea", consumes: "tea", setFlags: ["route_chosen", "wall_crossed", "rain_started", "final_gate_open"], openBarrier: "final-main-gate", climb: { a: v(22, 9.9), b: v(22, 11.1) }, checkpoint: "প্রধান গেট পার", phase: "escape", once: true }, { id: "chocolate_for_keeper", at: v(22, 10.5), label: "চকলেট দিয়ে দারোয়ানকে ভুলিয়ে গেট পার হও", requireItem: "chocolate", consumes: "chocolate", setFlags: ["route_chosen", "wall_crossed", "rain_started", "final_gate_open"], openBarrier: "final-main-gate", climb: { a: v(22, 9.9), b: v(22, 11.1) }, checkpoint: "প্রধান গেট পার", phase: "escape", once: true }, { id: "tea_vendor", at: v(31, 8), label: "৫ কয়েনে চা নাও", cost: 5, give: "tea" }, { id: "chocolate_vendor", at: v(33, 8), label: "৮ কয়েনে চকলেট নাও", cost: 8, give: "chocolate" }, { id: "van_route", at: v(36, 17), label: "ভ্যানের আড়াল ধরে মূল রাস্তা ধরো", requireFlags: ["rope_taken"], setFlags: ["route_chosen", "wall_crossed", "rain_started"], teleport: v(24, 13), checkpoint: "ভ্যানের আড়াল", phase: "escape", once: true }, { id: "umbrella", at: v(21, 12), label: "ছাতা নাও", give: "umbrella", setFlags: ["umbrella_taken"], once: true }, { id: "bike", at: v(22, 11.8), label: "সাইকেল চালাও", vehicle: "bike", setFlags: ["bike_mounted"], once: true }],
  escapeSteps: [...level1.escapeSteps.slice(0, 3), { text: "ল্যাব থেকে দড়ি নাও", flags: ["rope_taken"], target: v(7, 6) }, { text: "চা/চকলেট দিয়ে দারোয়ানকে ভুলিয়ে গেট নাও, অথবা ভ্যানের আড়াল ধরো", flags: ["route_chosen"], target: v(22, 10.5) }, { text: "মহল্লার গলি পেরিয়ে মাঠের দিকে যাও", flags: ["reached_field"], target: v(23, 12.8) }, { text: "পাড়ার বড় ক্রিকেট মাঠে পৌঁছাও", flags: ["match_started"], target: v(42, 32) }],
  guards: [
    ...level1.guards.filter((guard) => guard.id !== "sir"),
    { id: "tea_elder", name: "চায়ের দোকানের মুরুব্বি", kind: "aunty", watcher: true, view: 6, fov: 80, hear: { walk: 1, run: 4, brk: 5 }, speed: 0, runSpeed: 0, route: [{ at: v(31, 10), wait: 999, label: "চায়ের বেঞ্চ", look: v(27, 11) }] },
    { id: "shop_keeper", name: "বাজারের দোকানি", kind: "shop", view: 5, fov: 90, hear: { walk: 2, run: 5, brk: 6 }, speed: 1, runSpeed: 2, route: [{ at: v(36, 12), wait: 15, label: "দোকানের সামনে", look: v(34, 15) }, { at: v(28, 12), wait: 12, label: "বাজারের পথ" }] },
    { id: "final_gatekeeper", name: "প্রধান ফটকের দারোয়ান", kind: "darwan", view: 7, fov: 95, hear: { walk: 2, run: 5, brk: 6 }, speed: 1, runSpeed: 3, route: [{ at: v(22, 9.5), wait: 12, label: "প্রধান ফটক", look: v(22, 11) }, { at: v(28, 9.5), wait: 10, label: "গেটের পাশ" }] },
  ],
  noises: [{ id: "mud", rect: r(6, 11, 16, 12.3), kind: "water", label: "কাদা" }, { id: "market_brick", rect: r(25, 14, 38, 15.5), kind: "brick", label: "বাজারের ইটের রাস্তা" }],
  coins: 200, opponent: "মোড়ের বাঘ", starRule: "roofRoute", stars: ["মাঠে পৌঁছানো", "ম্যাচ জেতা", "ছাদের রাস্তা"], unlock: "ছাতা", match: { ...level1.match, opponent: "মোড়ের বাঘ", target: 10, balls: 6, idealPlay: "শেষ ওভারে ১০ রান — টাইমিং ঠিক হলে চার ও ছক্কায় জয়", wet: true, switchBatsman: true },
  props: [{ kind: "stall", at: v(31, 8) }, { kind: "counter", at: v(33, 8) }, { kind: "house", at: v(28, 3) }, { kind: "house", at: v(36, 4) }, { kind: "house", at: v(48, 3) }, { kind: "house", at: v(57, 6) }, { kind: "rickshaw", at: v(28, 13) }, { kind: "stall", at: v(48, 11) }, { kind: "counter", at: v(51, 11) }, { kind: "house", at: v(44, 21) }, { kind: "house", at: v(56, 23) }, { kind: "bike", at: v(22, 11.8) }, { kind: "tree", at: v(3, 23) }, { kind: "tree", at: v(11, 25) }, { kind: "tree", at: v(34, 22) }, { kind: "tree", at: v(18, 38) }, { kind: "tree", at: v(59, 39) }, { kind: "van", at: v(36, 17) }],
  matchSpot: v(42, 32),
  returnSpawn: v(42, 32),
  dialogs: { ...level1.dialogs, d1: { speaker: "nira", text: "আজ পাড়া বনাম স্কুলের ফাইনাল! মাঠে পৌঁছাতে আগে ল্যাবের দড়ি নিতে হবে।", choices: [{ label: "ছাদের রাস্তা?", next: "d2a" }, { label: "ভবন দিয়ে?", next: "d2b" }] }, d2a: { speaker: "nira", text: "ছাদের রাস্তা দ্রুত, কিন্তু খোলা। শেষে এক ওভারে ১০ রান—বল দেখে শট নিও!" }, d2b: { speaker: "motu", text: "নির্মাণাধীন ভবনে আড়াল আছে, তবে ইট ফেললে শব্দ হবে। মাঠে গেলে ছয় বলে ১০ রান তুলতে হবে!" } },
};

export const FIRST_LEVELS: ReadonlyArray<LevelDef> = [level1, level2, level3, level4, level5].map((level) => expandCampus(level));

export function getLevel(num: number): LevelDef {
  if (num === CITY_PROTOTYPE.num) {
    return CITY_PROTOTYPE;
  }
  return FIRST_LEVELS.find((level) => level.num === num) ?? expandCampus(level1);
}
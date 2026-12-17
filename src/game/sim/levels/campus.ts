import { r } from "../geometry";
import type { Interactable, LevelDef, Rect, Vec2, Waypoint } from "../types";
import { benches, door, hwall, vwall } from "./helpers";

// Expand the school and road without separating mission objects from their collision geometry.
export function campusPosition(at: Vec2): Vec2 {
  let z = at.z;
  if (z <= 4.5) {
    z *= 10 / 4.5;
  } else if (z <= 10.5) {
    z += 5.5;
  } else if (z < 12.5) {
    z = 16 + (z - 10.5) * 3;
  } else {
    z += 9.5;
  }
  return { x: at.x, z };
}

function campusRect(rect: Rect): Rect {
  const start = campusPosition({ x: rect.x0, z: rect.z0 });
  const end = campusPosition({ x: rect.x1, z: rect.z1 });
  return r(start.x, start.z, end.x, end.z);
}

function campusWaypoint(point: Waypoint): Waypoint {
  const next: Waypoint = Object.assign({}, point, { at: campusPosition(point.at) });
  if (point.look !== undefined) {
    next.look = campusPosition(point.look);
  }
  return next;
}

function campusInteraction(item: Interactable): Interactable {
  const next: Interactable = Object.assign({}, item, { at: campusPosition(item.at) });
  if (item.climb !== undefined) {
    next.climb = { a: campusPosition(item.climb.a), b: campusPosition(item.climb.b) };
  }
  if (item.teleport !== undefined) {
    next.teleport = campusPosition(item.teleport);
  }
  if (item.sendChar !== undefined) {
    next.sendChar = Object.assign({}, item.sendChar, { to: campusPosition(item.sendChar.to) });
  }
  return next;
}

type Barrier = LevelDef["barriers"][number];
type Guard = LevelDef["guards"][number];
type Step = LevelDef["escapeSteps"][number];

function campusBarrier(barrier: Barrier): Barrier {
  const next: Barrier = Object.assign({}, barrier, { rect: campusRect(barrier.rect) });
  if (barrier.id.startsWith("class-wall-")) {
    next.render = false;
  }
  return next;
}

function campusGuard(guard: Guard): Guard {
  const next: Guard = Object.assign({}, guard, { route: guard.route.map((point) => campusWaypoint(point)) });
  if (guard.returnRoute !== undefined) {
    next.returnRoute = guard.returnRoute.map((point) => campusWaypoint(point));
  }
  if (guard.sleepAt !== undefined) {
    next.sleepAt = campusPosition(guard.sleepAt);
  }
  if (guard.detours !== undefined) {
    next.detours = guard.detours.map((point) => campusPosition(point));
  }
  return next;
}

function campusStep(step: Step): Step {
  const next: Step = Object.assign({}, step);
  if (step.target !== undefined) {
    next.target = campusPosition(step.target);
  }
  return next;
}

export function neighborhoodHomes(width: number, height: number): Array<Rect> {
  return [28, 45, height - 7].flatMap((z) => [width - 23, width - 9].map((x) => r(x - 4, z - 3, x + 4, z + 3)));
}

export function expandCampus(level: LevelDef): LevelDef {
  const annex = level.width + 4;
  const width = level.width + 72;
  const height = level.height + 49.5;
  const rooms = [annex, annex + 14];
  const spawns = Object.fromEntries(Object.entries(level.spawns).map(([id, at]) => [id, campusPosition(at)]));
  return {
    ...level,
    width,
    height,
    spawns,
    returnSpawn: campusPosition(level.returnSpawn),
    matchSpot: campusPosition(level.matchSpot),
    classRects: [...level.classRects.map((rect) => campusRect(rect)), ...rooms.map((x) => r(x, 0, x + 12, 10))],
    zones: [
      ...level.zones.map((zone) => ({ ...zone, rect: campusRect(zone.rect) })),
      { label: "সংযুক্ত স্কুল বারান্দা", kind: "corridor", rect: r(24, 10, width, 13.5) },
      ...rooms.map((x, index) => ({ label: index === 0 ? "সপ্তম শ্রেণি" : "নবম শ্রেণি", kind: "class", rect: r(x, 0, x + 12, 10) } satisfies LevelDef["zones"][number])),
      { label: "স্কুলের বাইরের ছয় মিটার সড়ক", kind: "road", rect: r(0, 16, width, 22) },
      { label: "পাড়ার বড় উঠান", kind: "grass", rect: r(0, level.height + 9.5, width, height) },
      { label: "পাড়ার প্রধান রাস্তা", kind: "road", rect: r(0, 36, width, 42) },
      { label: "বাড়ির পাশের গলি", kind: "alley", rect: r(width - 33, 22, width - 27, height) },
    ],
    barriers: [
      ...level.barriers.filter((barrier) => !barrier.id.startsWith("cw-")).map((barrier) => campusBarrier(barrier)),
      ...neighborhoodHomes(width, height).map((rect, index) => ({ id: `neighborhood-home-${index}`, rect, look: "high", blocksSight: true, render: false } satisfies Barrier)),
      ...hwall("cw", 10, 0, 24, [[2, 4], [12, 14]], "high"),
      door("classBackDoor", 2, 4, 10, "back_door_open"),
      ...hwall("class-front", 0, 0, 24, [], "high"),
      ...rooms.flatMap((x, index) => [
        vwall(`annex-left-${index}`, x, 0, 10, "high"),
        vwall(`annex-right-${index}`, x + 12, 0, 10, "high"),
        ...hwall(`annex-front-${index}`, 0, x, x + 12, [], "high"),
        ...hwall(`annex-rear-${index}`, 10, x, x + 12, [[x + 5, x + 7]], "high"),
        door(`annex-door-${index}`, x + 5, x + 7, 10, `annex_open_${index}`),
        ...benches(`annex-bench-${index}`, [3, 5, 7], [[x + 1, x + 4.5], [x + 7.5, x + 11]]),
      ]),
    ],
    hides: level.hides.map((spot) => ({ ...spot, rect: campusRect(spot.rect) })),
    noises: level.noises.map((noise) => ({ ...noise, rect: campusRect(noise.rect) })),
    guards: level.guards.map(campusGuard),
    interactables: [
      ...level.interactables.map((item) => campusInteraction(item)),
      { id: "back_door", at: { x: 3, z: 9.6 }, label: "পেছনের দরজা খোলো", requireFlags: ["has_bag"], setFlags: ["back_door_open", "door_open", "at_door"], once: true, phase: "escape", checkpoint: "পেছনের দরজা", openBarrier: "classBackDoor" },
      ...rooms.map((x, index) => ({ id: `annex-open-${index}`, at: { x: x + 6, z: 10 }, label: "ক্লাসরুমের দরজা খোলো", setFlags: [`annex_open_${index}`], once: true, openBarrier: `annex-door-${index}` })),
    ],
    triggers: level.triggers.map((trigger) => ({ ...trigger, rect: campusRect(trigger.rect) })),
    escapeSteps: level.escapeSteps.map(campusStep),
    returnSteps: level.returnSteps.map(campusStep),
    props: [
      ...(level.props ?? []).map((prop) => Object.assign({}, prop, { at: campusPosition(prop.at) })),
      ...rooms.flatMap((x) => [{ kind: "board", at: { x: x + 6, z: 0.2 } }, { kind: "desk", at: { x: x + 6, z: 1.2 } }] satisfies NonNullable<LevelDef["props"]>),
      { kind: "stall", at: { x: width - 4, z: 15 } },
      { kind: "tree", at: { x: width - 4, z: 24 } },
    ],
  };
}
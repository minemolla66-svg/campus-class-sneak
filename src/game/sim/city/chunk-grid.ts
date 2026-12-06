import type { Vec2 } from "../types";

export const CITY_CHUNK_SIZE = 60;
export const CITY_GRID_SIZE = 5;

export type CityChunkKind =
  | "field"
  | "market"
  | "river"
  | "bridge"
  | "brick-yard"
  | "park"
  | "intersection"
  | "bus-stop"
  | "hospital"
  | "railway"
  | "slum"
  | "shop"
  | "school"
  | "mosque"
  | "cyber-cafe"
  | "pond"
  | "alley"
  | "coaching"
  | "cinema"
  | "pavement"
  | "farmland"
  | "cricket"
  | "tea-shop"
  | "truck-stop"
  | "highway";

export interface CityChunk {
  gridX: number;
  gridZ: number;
  kind: CityChunkKind;
  label: string;
  center: Vec2;
}

const CHUNK_LAYOUT: ReadonlyArray<ReadonlyArray<{ kind: CityChunkKind; label: string }>> = [
  [
    { kind: "field", label: "মাঠ" },
    { kind: "market", label: "বাজার" },
    { kind: "river", label: "নদীঘাট" },
    { kind: "bridge", label: "ব্রিজ" },
    { kind: "brick-yard", label: "ইটভাটা" },
  ],
  [
    { kind: "park", label: "পার্ক" },
    { kind: "intersection", label: "মোড়" },
    { kind: "bus-stop", label: "বাসস্ট্যান্ড" },
    { kind: "hospital", label: "হাসপাতাল" },
    { kind: "railway", label: "রেলস্টেশন" },
  ],
  [
    { kind: "slum", label: "বস্তি" },
    { kind: "shop", label: "দোকান" },
    { kind: "school", label: "স্কুল" },
    { kind: "mosque", label: "মসজিদ" },
    { kind: "cyber-cafe", label: "সাইবার ক্যাফে" },
  ],
  [
    { kind: "pond", label: "পুকুর" },
    { kind: "alley", label: "গলি" },
    { kind: "coaching", label: "কোচিং" },
    { kind: "cinema", label: "সিনেমা" },
    { kind: "pavement", label: "ফুটপাত" },
  ],
  [
    { kind: "farmland", label: "খেত" },
    { kind: "cricket", label: "ক্রিকেট মাঠ" },
    { kind: "tea-shop", label: "চায়ের দোকান" },
    { kind: "truck-stop", label: "ট্রাক স্ট্যান্ড" },
    { kind: "highway", label: "হাইওয়ে" },
  ],
];

export function getCityChunkGrid(): Array<CityChunk> {
  const chunks: Array<CityChunk> = [];
  for (let gridZ = 0; gridZ < CITY_GRID_SIZE; gridZ += 1) {
    for (let gridX = 0; gridX < CITY_GRID_SIZE; gridX += 1) {
      const layout = CHUNK_LAYOUT[gridZ]?.[gridX];
      if (layout === undefined) {
        continue;
      }
      chunks.push({
        gridX,
        gridZ,
        kind: layout.kind,
        label: layout.label,
        center: {
          x: gridX * CITY_CHUNK_SIZE + CITY_CHUNK_SIZE / 2,
          z: gridZ * CITY_CHUNK_SIZE + CITY_CHUNK_SIZE / 2,
        },
      });
    }
  }
  return chunks;
}

export function getCityChunk(position: Vec2): CityChunk | null {
  const gridX = Math.floor(position.x / CITY_CHUNK_SIZE);
  const gridZ = Math.floor(position.z / CITY_CHUNK_SIZE);
  if (gridX < 0 || gridZ < 0 || gridX >= CITY_GRID_SIZE || gridZ >= CITY_GRID_SIZE) {
    return null;
  }
  return getCityChunkGrid().find((chunk) => chunk.gridX === gridX && chunk.gridZ === gridZ) ?? null;
}

export function getNearbyCityChunks(position: Vec2, radius = 1): Array<CityChunk> {
  const center = getCityChunk(position);
  if (center === null) {
    return [];
  }
  return getCityChunkGrid().filter((chunk) => (
    Math.abs(chunk.gridX - center.gridX) <= radius
    && Math.abs(chunk.gridZ - center.gridZ) <= radius
  ));
}

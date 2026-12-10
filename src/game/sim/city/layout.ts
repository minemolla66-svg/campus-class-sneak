import { CITY_CHUNK_SIZE, getCityChunkGrid } from "./chunk-grid";
import type { CityChunk } from "./chunk-grid";
import { r } from "../geometry";
import type { Barrier, Vec2 } from "../types";

export interface CityBlock {
  id: string;
  at: Vec2;
  width: number;
  depth: number;
  height: number;
  facade: "wallTop" | "wall" | "teal";
}

export function chunkBuildings(chunk: CityChunk): Array<CityBlock> {
  if (["river", "pond", "park", "field", "farmland", "cricket", "bridge", "highway"].includes(chunk.kind)) {
    return [];
  }
  return [-1, 1].flatMap((x) => [-1, 1].map((z) => ({
    id: `block-${chunk.gridX}-${chunk.gridZ}-${x}-${z}`,
    at: { x: chunk.center.x + x * 17, z: chunk.center.z + z * 17 },
    width: chunk.kind === "school" ? 18 : 12,
    depth: chunk.kind === "school" ? 14 : 12,
    height: chunk.kind === "school" || chunk.kind === "hospital" ? 7 : 3.5 + ((chunk.gridX + chunk.gridZ) % 3) * 1.8,
    facade: x < 0 ? "wallTop" : z < 0 ? "wall" : "teal",
  })));
}

export function cityBuildingBarriers(): Array<Barrier> {
  return getCityChunkGrid().flatMap((chunk) => chunkBuildings(chunk)).map((block) => ({
    id: block.id,
    rect: r(block.at.x - block.width / 2, block.at.z - block.depth / 2, block.at.x + block.width / 2, block.at.z + block.depth / 2),
    look: "high",
    blocksSight: true,
    render: false,
  }));
}

export function districtPosition(kind: CityChunk["kind"]): Vec2 {
  return { ...(getCityChunkGrid().find((chunk) => chunk.kind === kind)?.center ?? { x: CITY_CHUNK_SIZE / 2, z: CITY_CHUNK_SIZE / 2 }) };
}

export function cityTrafficPosition(time: number, index: number): { at: Vec2; yaw: number } {
  const direction = index % 2 === 0 ? 1 : -1;
  const travelled = ((time * (3 + index % 3) * direction + index * 47) % 300 + 300) % 300;
  const lane = 30 + (index % 5) * CITY_CHUNK_SIZE + direction * 1.5;
  return index < 5
    ? { at: { x: travelled, z: lane }, yaw: direction * Math.PI / 2 }
    : { at: { x: lane, z: travelled }, yaw: direction === 1 ? 0 : Math.PI };
}
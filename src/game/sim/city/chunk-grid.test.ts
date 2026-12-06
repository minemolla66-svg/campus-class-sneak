import { describe, expect, it } from "vitest";
import {
  CITY_CHUNK_SIZE,
  CITY_GRID_SIZE,
  getCityChunk,
  getNearbyCityChunks,
} from "./chunk-grid";

describe("city chunk grid", () => {
  it("creates a 5 by 5 chunk world", () => {
    const corner = getCityChunk({ x: 0, z: 0 });
    const opposite = getCityChunk({
      x: CITY_CHUNK_SIZE * CITY_GRID_SIZE - 1,
      z: CITY_CHUNK_SIZE * CITY_GRID_SIZE - 1,
    });
    expect(corner?.kind).toBe("field");
    expect(corner?.label).toBe("মাঠ");
    expect(opposite?.kind).toBe("highway");
  });

  it("keeps positions outside the world unmounted", () => {
    expect(getCityChunk({ x: -1, z: 10 })).toBeNull();
    expect(getCityChunk({ x: 301, z: 150 })).toBeNull();
  });

  it("returns only nearby chunks around the school spawn", () => {
    const chunks = getNearbyCityChunks({ x: 150, z: 150 }, 1);
    expect(chunks).toHaveLength(9);
    expect(chunks.some((chunk) => chunk.kind === "school")).toBe(true);
  });
});

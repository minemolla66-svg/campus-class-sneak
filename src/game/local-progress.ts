import { z } from "zod";
import { EMPTY_SAVE } from "./sim/progress";
import type { SaveData } from "./sim/progress";

const saveSchema = z.object({
  unlocked: z.number().int().min(1).max(5),
  stars: z.record(z.string(), z.tuple([z.boolean(), z.boolean(), z.boolean()])),
  coins: z.number().int().nonnegative(),
  rep: z.number().min(0).max(100),
});

export function loadProgress(): SaveData {
  try {
    const raw = localStorage.getItem("class-bunk-progress-v1");
    if (raw !== null) {
      const result = saveSchema.safeParse(JSON.parse(raw));
      if (result.success) {
        return result.data;
      }
    }
  } catch {
    return { ...EMPTY_SAVE, stars: {} };
  }
  return { ...EMPTY_SAVE, stars: {} };
}

export function saveProgress(save: SaveData): boolean {
  try {
    localStorage.setItem("class-bunk-progress-v1", JSON.stringify(save));
  } catch {
    return false;
  }
  return true;
}
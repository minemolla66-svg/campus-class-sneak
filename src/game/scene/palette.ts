import { useEffect, useState } from "react";

const TOKEN_NAMES = ["sky", "grass", "grassLight", "floor", "floorLine", "wall", "wallTop", "wood", "chalk", "road", "pitch", "paper", "ink", "green", "yellow", "orange", "red", "black", "teal"];

export interface ScenePalette {
  sky: string;
  grass: string;
  grassLight: string;
  floor: string;
  floorLine: string;
  wall: string;
  wallTop: string;
  wood: string;
  chalk: string;
  road: string;
  pitch: string;
  paper: string;
  ink: string;
  green: string;
  yellow: string;
  orange: string;
  red: string;
  black: string;
  teal: string;
}

export function useScenePalette(): ScenePalette | null {
  const [palette, setPalette] = useState<ScenePalette | null>(null);
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (context === null) {
      return;
    }
    const styles = getComputedStyle(document.documentElement);
    const values = TOKEN_NAMES.map((token) => {
      context.fillStyle = styles.getPropertyValue(`--scene-${token}`).trim();
      context.fillRect(0, 0, 1, 1);
      const pixel = context.getImageData(0, 0, 1, 1).data;
      return `rgb(${pixel[0] ?? 0}, ${pixel[1] ?? 0}, ${pixel[2] ?? 0})`;
    });
    const [sky, grass, grassLight, floor, floorLine, wall, wallTop, wood, chalk, road, pitch, paper, ink, green, yellow, orange, red, black, teal] = values;
    if (sky === undefined || grass === undefined || grassLight === undefined || floor === undefined || floorLine === undefined || wall === undefined || wallTop === undefined || wood === undefined || chalk === undefined || road === undefined || pitch === undefined || paper === undefined || ink === undefined || green === undefined || yellow === undefined || orange === undefined || red === undefined || black === undefined || teal === undefined) {
      return;
    }
    setPalette({ sky, grass, grassLight, floor, floorLine, wall, wallTop, wood, chalk, road, pitch, paper, ink, green, yellow, orange, red, black, teal });
  }, []);
  return palette;
}
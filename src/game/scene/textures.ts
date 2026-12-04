import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";
import { mulberry32 } from "../sim/geometry";

export function surfaceTexture(base: string, detail: string, kind: "grass" | "floor" | "wood"): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context !== null) {
    context.fillStyle = base;
    context.fillRect(0, 0, 128, 128);
    context.strokeStyle = detail;
    context.fillStyle = detail;
    const random = mulberry32(33);
    if (kind === "grass") {
      for (let i = 0; i < 450; i += 1) {
        context.globalAlpha = 0.2 + random() * 0.4;
        context.fillRect(random() * 128, random() * 128, 1, 2 + random() * 3);
      }
    } else if (kind === "floor") {
      context.lineWidth = 1;
      for (let i = 0; i < 128; i += 32) {
        context.beginPath();
        context.moveTo(i, 0);
        context.lineTo(i, 128);
        context.moveTo(0, i);
        context.lineTo(128, i);
        context.stroke();
      }
    } else {
      for (let i = 0; i < 128; i += 6) {
        context.globalAlpha = 0.2;
        context.fillRect(0, i, 128, 1);
      }
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(kind === "grass" ? 8 : 4, kind === "grass" ? 8 : 4);
  return texture;
}
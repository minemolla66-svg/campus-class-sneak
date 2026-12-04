import { useEffect, useMemo } from "react";
import type { ReactElement } from "react";
import { CanvasTexture, SRGBColorSpace } from "three";

export function SceneLabel({ text, background, foreground, y = 1.6 }: { text: string; background: string; foreground: string; y?: number }): ReactElement {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context !== null) {
      context.fillStyle = background;
      context.fillRect(0, 0, 512, 128);
      context.fillStyle = foreground;
      context.font = 'bold 45px "Noto Sans Bengali", sans-serif';
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(text, 256, 64, 480);
    }
    const result = new CanvasTexture(canvas);
    result.colorSpace = SRGBColorSpace;
    return result;
  }, [text, background, foreground]);
  useEffect(() => () => { texture.dispose(); }, [texture]);
  return <sprite position={[0, y, 0]} scale={[1.1, 0.28, 1]}><spriteMaterial map={texture} depthTest={false} /></sprite>;
}
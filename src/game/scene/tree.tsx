import { useEffect, useMemo } from "react";
import { CanvasTexture, Color, IcosahedronGeometry, RepeatWrapping, SRGBColorSpace } from "three";
import type { ReactElement } from "react";
import { mulberry32 } from "../sim/geometry";

interface Cluster {
  x: number;
  y: number;
  z: number;
  size: number;
  shade: number;
}

const LEAF_GREENS = ["#2f5d2a", "#3d7a33", "#4c8a3a", "#5f9a45"];

function leafTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context !== null) {
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, 128, 128);
    const random = mulberry32(7);
    for (let i = 0; i < 900; i += 1) {
      const light = 120 + Math.floor(random() * 135);
      context.fillStyle = `rgb(${light},${light},${light})`;
      context.beginPath();
      context.ellipse(random() * 128, random() * 128, 1.5 + random() * 2.5, 1 + random() * 1.5, random() * Math.PI, 0, Math.PI * 2);
      context.fill();
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

function barkTexture(): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (context !== null) {
    context.fillStyle = "#5a4330";
    context.fillRect(0, 0, 64, 128);
    const random = mulberry32(11);
    for (let i = 0; i < 70; i += 1) {
      context.fillStyle = random() > 0.5 ? "#3e2d20" : "#77604a";
      context.fillRect(random() * 64, random() * 128, 1 + random() * 2, 10 + random() * 30);
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  return texture;
}

// One lumpy leaf blob shared by every tree; jittered vertices make the crown read as foliage, not a ball.
function lumpyGeometry(): IcosahedronGeometry {
  const geometry = new IcosahedronGeometry(1, 3);
  const position = geometry.getAttribute("position");
  const random = mulberry32(21);
  for (let i = 0; i < position.count; i += 1) {
    const scale = 0.82 + random() * 0.32;
    position.setXYZ(i, position.getX(i) * scale, position.getY(i) * scale, position.getZ(i) * scale);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function Tree({ seed, height }: { seed: number; height: number }): ReactElement {
  const leaves = useMemo(leafTexture, []);
  const bark = useMemo(barkTexture, []);
  const blob = useMemo(lumpyGeometry, []);
  useEffect(() => () => {
    leaves.dispose();
    bark.dispose();
    blob.dispose();
  }, [leaves, bark, blob]);
  const clusters = useMemo(() => {
    const random = mulberry32(seed);
    const out: Array<Cluster> = [];
    const crown = height * 0.68;
    for (let i = 0; i < 11; i += 1) {
      const angle = random() * Math.PI * 2;
      const reach = random() * height * 0.28;
      out.push({ x: Math.cos(angle) * reach, y: crown + (random() - 0.4) * height * 0.3, z: Math.sin(angle) * reach, size: height * (0.16 + random() * 0.12), shade: Math.floor(random() * LEAF_GREENS.length) });
    }
    return out;
  }, [seed, height]);
  const trunkHeight = height * 0.62;
  return <group rotation-y={seed}>
    <mesh position-y={trunkHeight / 2} castShadow receiveShadow>
      <cylinderGeometry args={[height * 0.035, height * 0.06, trunkHeight, 9]} />
      <meshStandardMaterial map={bark} roughness={1} />
    </mesh>
    {[0, 2.1, 4.2].map((angle) => <mesh key={angle} position={[Math.cos(angle) * height * 0.09, trunkHeight * 0.85, Math.sin(angle) * height * 0.09]} rotation={[Math.sin(angle) * 0.7, 0, -Math.cos(angle) * 0.7]} castShadow>
      <cylinderGeometry args={[height * 0.015, height * 0.03, height * 0.3, 6]} />
      <meshStandardMaterial map={bark} roughness={1} />
    </mesh>)}
    {clusters.map((cluster, index) => <mesh key={index} geometry={blob} position={[cluster.x, cluster.y, cluster.z]} scale={cluster.size} castShadow receiveShadow>
      <meshStandardMaterial map={leaves} color={new Color(LEAF_GREENS[cluster.shade] ?? "#3d7a33")} roughness={0.95} />
    </mesh>)}
  </group>;
}

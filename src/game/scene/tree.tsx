import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { CanvasTexture, Color, CylinderGeometry, IcosahedronGeometry, MeshStandardMaterial, Object3D, RepeatWrapping, SRGBColorSpace } from "three";
import type { InstancedMesh, Matrix4 } from "three";
import type { ReactElement, RefObject } from "react";
import { mulberry32 } from "../sim/geometry";
import { surfaceTexture } from "./textures";
import type { ScenePalette } from "./palette";

interface TreeSpec {
  x: number;
  z: number;
  seed: number;
  height: number;
}

interface ForestProps {
  trees: Array<TreeSpec>;
  palette: ScenePalette;
}

interface ForestMatrices {
  trunks: Array<Matrix4>;
  branches: Array<Matrix4>;
  leaves: Array<Matrix4>;
  leafColors: Array<Color>;
}

function makeTransform(
  position: [number, number, number],
  rotation: [number, number, number],
  scale: [number, number, number],
): Matrix4 {
  const object = new Object3D();
  object.position.set(...position);
  object.rotation.set(...rotation);
  object.scale.set(...scale);
  object.updateMatrix();
  return object.matrix.clone();
}

function writeInstances(mesh: InstancedMesh | null, matrices: Array<Matrix4>, colors?: Array<Color>): void {
  if (mesh === null) {
    return;
  }
  matrices.forEach((matrix, index) => {
    mesh.setMatrixAt(index, matrix);
    const color = colors?.[index];
    if (color !== undefined) {
      mesh.setColorAt(index, color);
    }
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor !== null) {
    mesh.instanceColor.needsUpdate = true;
  }
  mesh.computeBoundingSphere();
}

function makeForest(trees: Array<TreeSpec>, palette: ScenePalette): ForestMatrices {
  const trunks: Array<Matrix4> = [];
  const branches: Array<Matrix4> = [];
  const leaves: Array<Matrix4> = [];
  const leafColors: Array<Color> = [];
  const greens = [palette.grass, palette.grassLight, palette.green];
  for (const tree of trees) {
    const random = mulberry32(tree.seed);
    const trunkHeight = tree.height * 0.62;
    trunks.push(makeTransform([tree.x, trunkHeight / 2, tree.z], [0, tree.seed, 0], [tree.height * 0.25, trunkHeight, tree.height * 0.25]));
    for (const angle of [0, 2.1, 4.2]) {
      branches.push(makeTransform(
        [tree.x + Math.cos(angle) * tree.height * 0.09, trunkHeight * 0.85, tree.z + Math.sin(angle) * tree.height * 0.09],
        [Math.sin(angle) * 0.7, 0, -Math.cos(angle) * 0.7],
        [tree.height * 0.12, tree.height * 0.3, tree.height * 0.12],
      ));
    }
    for (let index = 0; index < 8; index += 1) {
      const angle = random() * Math.PI * 2;
      const reach = random() * tree.height * 0.28;
      const size = tree.height * (0.16 + random() * 0.12);
      leaves.push(makeTransform(
        [tree.x + Math.cos(angle) * reach, trunkHeight + (0.16 + random() * 0.22) * tree.height, tree.z + Math.sin(angle) * reach],
        [random() * 0.25, random() * Math.PI, random() * 0.25],
        [size, size * 0.82, size],
      ));
      const colorIndex = Math.floor(random() * greens.length);
      leafColors.push(new Color(greens[colorIndex] ?? palette.grass));
    }
  }
  return { trunks, branches, leaves, leafColors };
}

function sync(mesh: RefObject<InstancedMesh | null>, matrices: Array<Matrix4>, colors?: Array<Color>): void {
  writeInstances(mesh.current, matrices, colors);
}

export function Forest({ trees, palette }: ForestProps): ReactElement {
  const trunks = useRef<InstancedMesh>(null);
  const branches = useRef<InstancedMesh>(null);
  const leaves = useRef<InstancedMesh>(null);
  const bark = useMemo(() => surfaceTexture(palette.wood, palette.pitch, "wood"), [palette]);
  const leafTexture = useMemo((): CanvasTexture => {
    const canvas = document.createElement("canvas");
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext("2d");
    if (context !== null) {
      context.fillStyle = "white";
      context.fillRect(0, 0, 32, 32);
      const random = mulberry32(7);
      for (let index = 0; index < 150; index += 1) {
        const shade = 120 + Math.floor(random() * 135);
        context.fillStyle = `rgb(${shade},${shade},${shade})`;
        context.fillRect(random() * 32, random() * 32, 1, 1);
      }
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    return texture;
  }, []);
  const matrices = useMemo(() => makeForest(trees, palette), [trees, palette]);
  const trunkGeometry = useMemo(() => new CylinderGeometry(0.055, 0.12, 1, 7), []);
  const branchGeometry = useMemo(() => new CylinderGeometry(0.03, 0.08, 1, 6), []);
  const leafGeometry = useMemo(() => {
    const geometry = new IcosahedronGeometry(1, 1);
    const position = geometry.getAttribute("position");
    const random = mulberry32(21);
    for (let index = 0; index < position.count; index += 1) {
      const scale = 0.82 + random() * 0.32;
      position.setXYZ(index, position.getX(index) * scale, position.getY(index) * scale, position.getZ(index) * scale);
    }
    geometry.computeVertexNormals();
    return geometry;
  }, []);
  const barkMaterial = useMemo(() => new MeshStandardMaterial({ map: bark, roughness: 1 }), [bark]);
  const leafMaterial = useMemo(() => new MeshStandardMaterial({ map: leafTexture, roughness: 0.95 }), [leafTexture]);

  useLayoutEffect(() => {
    sync(trunks, matrices.trunks);
    sync(branches, matrices.branches);
    sync(leaves, matrices.leaves, matrices.leafColors);
  }, [matrices]);
  useEffect(() => () => {
    bark.dispose();
    leafTexture.dispose();
    trunkGeometry.dispose();
    branchGeometry.dispose();
    leafGeometry.dispose();
    barkMaterial.dispose();
    leafMaterial.dispose();
  }, [bark, leafTexture, trunkGeometry, branchGeometry, leafGeometry, barkMaterial, leafMaterial]);

  return <group>
    <instancedMesh ref={trunks} args={[trunkGeometry, barkMaterial, matrices.trunks.length]} castShadow receiveShadow />
    <instancedMesh ref={branches} args={[branchGeometry, barkMaterial, matrices.branches.length]} castShadow receiveShadow />
    <instancedMesh ref={leaves} args={[leafGeometry, leafMaterial, matrices.leaves.length]} receiveShadow />
  </group>;
}

export function Tree({ seed, height, palette }: { seed: number; height: number; palette: ScenePalette }): ReactElement {
  return <Forest trees={[{ x: 0, z: 0, seed, height }]} palette={palette} />;
}

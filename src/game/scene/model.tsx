import { useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { Box3, Vector3 } from "three";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Object3D } from "three";
import type { ReactElement } from "react";

interface ModelProps {
  url: string;
  height: number;
}

export function Model({ url, height }: ModelProps): ReactElement {
  const { scene } = useGLTF(url);
  const object = useMemo(() => cloneNormalizedModel(scene, height), [scene, height]);
  return <primitive object={object} />;
}

export function cloneNormalizedModel(scene: Object3D, height: number): Object3D {
  const copy = clone(scene);
  const box = new Box3().setFromObject(copy);
  const size = box.getSize(new Vector3());
  const center = box.getCenter(new Vector3());
  const scale = height / Math.max(0.01, size.y);
  copy.scale.setScalar(scale);
  copy.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  copy.traverse((node) => {
    node.castShadow = true;
    node.receiveShadow = true;
  });
  return copy;
}
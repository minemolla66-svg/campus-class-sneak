import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import type { ReactElement } from "react";
import type { Group } from "three";

import babuAsset from "@/assets/models/person-babu.glb.asset.json";
import fatikAsset from "@/assets/models/person-fatik.glb.asset.json";
import girlFielderAsset from "@/assets/models/person-girl-fielder.glb.asset.json";
import headSirAsset from "@/assets/models/person-headsir.glb.asset.json";
import niraAsset from "@/assets/models/person-nira.glb.asset.json";
import rafiAsset from "@/assets/models/person-rafi.glb.asset.json";
import teacherAsset from "@/assets/models/person-teacher.glb.asset.json";
import tunuAsset from "@/assets/models/person-tunu.glb.asset.json";
import womanFielderAsset from "@/assets/models/person-woman-fielder.glb.asset.json";
import workerAsset from "@/assets/models/person-worker.glb.asset.json";
import { cloneNormalizedModel } from "./model";
import type { CharId, GuardKind } from "../sim/types";

export type CharacterPose = "idle" | "walk" | "run";

export const FRIEND_MODELS: Record<CharId, string> = {
  rafi: rafiAsset.url,
  fatik: fatikAsset.url,
  tunu: tunuAsset.url,
  motu: babuAsset.url,
  nira: niraAsset.url,
};

export const GUARD_MODELS: Record<GuardKind, string> = {
  kashem: workerAsset.url,
  darwan: workerAsset.url,
  jabbar: headSirAsset.url,
  shihab: teacherAsset.url,
  aunty: womanFielderAsset.url,
  shop: workerAsset.url,
  moto: teacherAsset.url,
  sir: teacherAsset.url,
  cctv: workerAsset.url,
};

export const FIELDER_MODELS: Array<string> = [girlFielderAsset.url, womanFielderAsset.url, tunuAsset.url];

interface AnimatedPersonProps {
  url: string;
  height: number;
  getPose: () => CharacterPose;
}

export function AnimatedPerson({ url, height, getPose }: AnimatedPersonProps): ReactElement {
  const { scene, animations } = useGLTF(url);
  const root = useRef<Group>(null);
  const activeClip = useRef<string | null>(null);
  const object = useMemo(() => cloneNormalizedModel(scene, height), [scene, height]);
  const { actions } = useAnimations(animations, root);

  useFrame(() => {
    const requestedPose = getPose();
    const desiredClip = requestedPose === "run" ? "run" : requestedPose === "walk" ? "walk" : "idle";
    const clip = animations.find((animation) => animation.name.toLowerCase() === desiredClip)
      ?? animations.find((animation) => animation.name.toLowerCase() === "idle");
    if (clip === undefined || clip.name === activeClip.current) {
      return;
    }
    const nextAction = actions[clip.name];
    if (nextAction === undefined || nextAction === null) {
      return;
    }
    if (activeClip.current !== null) {
      actions[activeClip.current]?.fadeOut(0.18);
    }
    nextAction.reset().fadeIn(0.18).play();
    activeClip.current = clip.name;
  });

  return <group ref={root}><primitive object={object} /></group>;
}
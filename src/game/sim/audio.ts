import type { Move } from "./types";

export type GameSound = "warning" | "caught" | "success" | "footstep" | "chalk";

interface AudioRig {
  context: AudioContext;
  master: GainNode;
  fan: GainNode;
  heartbeat: GainNode;
}

interface AudioState {
  level: number;
  mode: string;
  phase: string;
  move: Move;
  meter: number;
  clock: number;
  teacherWriting: boolean;
  guardsWalking: boolean;
}

let rig: AudioRig | null = null;
let nextFootstep = 0;
let nextChalk = 0;
let previousMode = "";

function getRig(): AudioRig | null {
  if (globalThis.document === undefined) {
    return null;
  }
  if (rig !== null) {
    return rig;
  }
  const AudioContextConstructor = globalThis.AudioContext;
  if (AudioContextConstructor === undefined) {
    return null;
  }
  const context = new AudioContextConstructor();
  const master = context.createGain();
  master.gain.value = 0.35;
  master.connect(context.destination);
  const fan = context.createGain();
  fan.gain.value = 0;
  fan.connect(master);
  const fanTone = context.createOscillator();
  fanTone.type = "sine";
  fanTone.frequency.value = 54;
  fanTone.connect(fan);
  fanTone.start();
  const heartbeat = context.createGain();
  heartbeat.gain.value = 0;
  heartbeat.connect(master);
  const heartTone = context.createOscillator();
  heartTone.type = "sine";
  heartTone.frequency.value = 48;
  heartTone.connect(heartbeat);
  heartTone.start();
  const pulse = context.createOscillator();
  const pulseDepth = context.createGain();
  pulse.frequency.value = 1.35;
  pulseDepth.gain.value = 0.035;
  pulse.connect(pulseDepth);
  pulseDepth.connect(heartbeat.gain);
  pulse.start();
  rig = { context, master, fan, heartbeat };
  return rig;
}

function tone(
  sound: GameSound,
  context: AudioContext,
  destination: AudioNode,
): void {
  const frequency: Record<GameSound, number> = {
    warning: 620,
    caught: 150,
    success: 880,
    footstep: 90,
    chalk: 1300,
  };
  const notes = sound === "success" ? [523, 659, 784, 1046] : [frequency[sound]];
  const duration = sound === "success" ? 0.5 : sound === "chalk" ? 0.06 : 0.22;
  notes.forEach((note, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + index * 0.1;
    oscillator.type = sound === "caught" ? "sawtooth" : sound === "chalk" ? "square" : "sine";
    oscillator.frequency.value = note;
    gain.gain.setValueAtTime(sound === "footstep" ? 0.025 : 0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  });
}

export function unlockGameAudio(): void {
  const audio = getRig();
  if (audio !== null && audio.context.state === "suspended") {
    void audio.context.resume();
  }
}

export function playGameSound(sound: GameSound): void {
  const audio = getRig();
  if (audio !== null) {
    tone(sound, audio.context, audio.master);
  }
}

export function updateGameAudio(state: AudioState): void {
  const audio = rig;
  if (audio === null) {
    return;
  }
  if (audio.context.state === "suspended") {
    void audio.context.resume();
  }
  const active = state.mode === "play" || state.mode === "dialog" || state.mode === "planning";
  const fanLevel = state.level === 1 && active ? 0.08 : 0;
  const heartLevel = state.mode === "play" && state.meter >= 50
    ? Math.min(0.08, 0.015 + (state.meter - 50) * 0.0013)
    : 0;
  audio.fan.gain.setTargetAtTime(fanLevel, audio.context.currentTime, 0.25);
  audio.heartbeat.gain.setTargetAtTime(heartLevel, audio.context.currentTime, 0.12);
  if (state.mode === "failed" && previousMode !== "failed") {
    tone("caught", audio.context, audio.master);
  }
  if (state.level === 1 && state.phase === "escape" && state.mode === "play" && state.teacherWriting && state.clock >= nextChalk) {
    tone("chalk", audio.context, audio.master);
    nextChalk = state.clock + 4.5;
  }
  if (
    state.mode === "play"
    && (state.move === "walk" || state.move === "run" || state.guardsWalking)
    && state.clock >= nextFootstep
  ) {
    tone("footstep", audio.context, audio.master);
    nextFootstep = state.clock + (state.move === "run" || state.guardsWalking ? 0.3 : 0.48);
  }
  previousMode = state.mode;
}

export function resetGameAudio(): void {
  nextFootstep = 0;
  nextChalk = 0;
  previousMode = "";
}

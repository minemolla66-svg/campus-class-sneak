import type { Move } from "./types";

export type GameSound = "warning" | "caught" | "success" | "footstep" | "runstep" | "chalk" | "teacher" | "bat" | "crowd" | "bell" | "rickshaw" | "train" | "door" | "kick" | "goalpost" | "whistle";

interface AudioRig {
  context: AudioContext;
  master: GainNode;
  fan: GainNode;
  heartbeat: GainNode;
  ambience: GainNode;
  rain: GainNode;
}

interface AudioState {
  level: number;
  mode: string;
  phase: string;
  move: Move;
  meter: number;
  clock: number;
  teacherWriting: boolean;
  teacherWarning: boolean;
  guardsWalking: boolean;
  rain: boolean;
}

let rig: AudioRig | null = null;
let nextFootstep = 0;
let nextChalk = 0;
let previousMode = "";
let previousTeacherWarning = false;
let nextTrain = 35;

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
  const ambience = context.createGain();
  ambience.gain.value = 0;
  ambience.connect(master);
  [185, 231, 278].forEach((frequency, index) => {
    const voice = context.createOscillator();
    const voiceGain = context.createGain();
    voice.type = "sine";
    voice.frequency.value = frequency;
    voice.detune.value = (index - 1) * 7;
    voiceGain.gain.value = 0.3;
    voice.connect(voiceGain);
    voiceGain.connect(ambience);
    voice.start();
  });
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
  const rain = context.createGain();
  rain.gain.value = 0;
  rain.connect(master);
  const rainBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const rainData = rainBuffer.getChannelData(0);
  for (let index = 0; index < rainData.length; index += 1) {
    rainData[index] = Math.random() * 2 - 1;
  }
  const rainNoise = context.createBufferSource();
  const rainFilter = context.createBiquadFilter();
  rainFilter.type = "lowpass";
  rainFilter.frequency.value = 1200;
  rainNoise.buffer = rainBuffer;
  rainNoise.loop = true;
  rainNoise.connect(rainFilter);
  rainFilter.connect(rain);
  rainNoise.start();
  rig = { context, master, fan, heartbeat, ambience, rain };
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
    runstep: 72,
    chalk: 1300,
    teacher: 265,
    bat: 210,
    crowd: 480,
    bell: 880,
    rickshaw: 1320,
    train: 220,
    door: 180,
    kick: 85,
    goalpost: 1400,
    whistle: 2600,
  };
  const notes = sound === "success" ? [523, 659, 784, 1046]
    : sound === "kick" ? [85, 40]
      : sound === "goalpost" ? [1400, 1800]
        : sound === "whistle" ? [2600, 2800]
    : sound === "teacher" ? [265, 310, 245]
      : sound === "bat" ? [210, 510]
        : sound === "crowd" ? [392, 523, 659, 784]
          : sound === "bell" ? [880, 660, 880]
            : sound === "rickshaw" ? [1320, 990]
              : sound === "train" ? [220, 196, 165]
          : [frequency[sound]];
  const duration = sound === "success" || sound === "crowd" || sound === "bell" ? 0.5 : sound === "kick" || sound === "goalpost" ? 0.24 : sound === "whistle" ? 0.12 : sound === "chalk" ? 0.06 : sound === "bat" || sound === "rickshaw" ? 0.14 : sound === "train" ? 0.75 : 0.22;
  notes.forEach((note, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + index * 0.1;
    oscillator.type = sound === "caught" || sound === "teacher" || sound === "train" ? "sawtooth" : sound === "chalk" || sound === "bat" || sound === "door" ? "square" : "sine";
    oscillator.frequency.value = note;
    if (sound === "kick") {
      oscillator.frequency.setValueAtTime(note, start);
      oscillator.frequency.exponentialRampToValueAtTime(40, start + duration);
    }
    if (sound === "train") {
      oscillator.frequency.setValueAtTime(note, start);
      oscillator.frequency.linearRampToValueAtTime(note * 1.08, start + duration);
    }
    gain.gain.setValueAtTime(sound === "footstep" ? 0.025 : sound === "runstep" ? 0.055 : sound === "teacher" ? 0.035 : sound === "crowd" ? 0.045 : sound === "door" ? 0.045 : sound === "train" ? 0.06 : 0.08, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(gain);
    gain.connect(destination);
    oscillator.start(start);
    oscillator.stop(start + duration);
  });
}

function speakTeacherLine(text: string): void {
  if (globalThis.speechSynthesis === undefined) {
    return;
  }
  globalThis.speechSynthesis.cancel();
  const line = new SpeechSynthesisUtterance(text);
  line.lang = "bn-BD";
  line.rate = 1.05;
  line.volume = 0.45;
  globalThis.speechSynthesis.speak(line);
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
  const ambienceLevel = state.level === 1 && active ? 0.035 : 0;
  const rainLevel = state.rain && active ? 0.075 : 0;
  const heartLevel = state.mode === "play" && state.meter >= 50
    ? Math.min(0.08, 0.015 + (state.meter - 50) * 0.0013)
    : 0;
  audio.fan.gain.setTargetAtTime(fanLevel, audio.context.currentTime, 0.25);
  audio.ambience.gain.setTargetAtTime(ambienceLevel, audio.context.currentTime, 0.4);
  audio.heartbeat.gain.setTargetAtTime(heartLevel, audio.context.currentTime, 0.12);
  audio.rain.gain.setTargetAtTime(rainLevel, audio.context.currentTime, 0.6);
  if (state.mode === "failed" && previousMode !== "failed") {
    tone("bell", audio.context, audio.master);
  }
  if (state.level === 1 && state.phase === "escape" && state.mode === "play" && state.teacherWriting && state.clock >= nextChalk) {
    tone("chalk", audio.context, audio.master);
    nextChalk = state.clock + 4.5;
  }
  if (state.level === 1 && state.phase === "escape" && state.mode === "play" && state.teacherWarning && !previousTeacherWarning) {
    tone("teacher", audio.context, audio.master);
    speakTeacherLine("স্যার ঘুরছেন! দ্রুত বেঞ্চে বসো।");
  }
  if (
    state.mode === "play"
    && (state.move === "walk" || state.move === "run" || state.guardsWalking)
    && state.clock >= nextFootstep
  ) {
    tone(state.move === "run" ? "runstep" : "footstep", audio.context, audio.master);
    nextFootstep = state.clock + (state.move === "run" || state.guardsWalking ? 0.3 : 0.48);
  }
  if (state.level === 3 && state.mode === "play" && state.clock >= nextTrain) {
    tone("train", audio.context, audio.master);
    nextTrain = state.clock + 35;
  }
  previousMode = state.mode;
  previousTeacherWarning = state.teacherWarning;
}

export function resetGameAudio(): void {
  nextFootstep = 0;
  nextChalk = 0;
  previousMode = "";
  previousTeacherWarning = false;
  nextTrain = 35;
}

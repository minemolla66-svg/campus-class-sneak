import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { GameScene } from "./scene/game-scene";
import { useScenePalette } from "./scene/palette";
import { BunkGame } from "./sim/game";
import type { GameInput } from "./sim/input";
import { GameHud } from "./ui/game-hud";
import { loadProgress, saveProgress } from "./local-progress";

export function ClassBunk(): ReactElement {
  const [game] = useState(() => new BunkGame());
  const [level, setLevel] = useState(1);
  const keys = useRef(new Set<string>());
  const touch = useRef<GameInput>({ forward: 0, right: 0, run: false });
  const wrapper = useRef<HTMLDivElement>(null);
  const palette = useScenePalette();
  const persist = useCallback(() => {
    if (!saveProgress(game.save)) {
      game.notice("এই ব্রাউজারে অগ্রগতি সংরক্ষণ করা যাচ্ছে না");
    }
  }, [game]);

  useEffect(() => {
    game.save = loadProgress();
    if (import.meta.env.DEV) {
      const params = new URLSearchParams(window.location.search);
      const requestedLevel = Number(params.get("level"));
      if (requestedLevel >= 1 && requestedLevel <= 6) {
        game.loadLevel(requestedLevel);
        setLevel(requestedLevel);
      }
      const debug = {
        snapshot: () => ({ level: game.level.num, mode: game.mode, phase: game.phase, position: { ...game.player().pos }, flags: [...game.flags], catches: game.stats.catches, clock: game.clock, cricket: { ...game.cricket }, objective: game.objective(), save: game.save }),
        sim: (seconds: number) => { for (let time = 0; time < seconds; time += 1 / 60) { game.step({ forward: 0, right: 0, run: false }, 1 / 60); } },
        goToLevel: (num: number) => { game.loadLevel(num); },
        teleport: (x: number, z: number) => { game.player().pos = { x, z }; },
        interact: () => { game.interact(); },
        timing: (position: number) => { game.cricket.marker = position; game.cricket.cooldown = 0; },
        capture: () => { game.capture(); },
      };
      Object.defineProperty(window, "__game", { configurable: true, value: debug });
    }
    function keyDown(event: KeyboardEvent): void {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(event.code)) {
        event.preventDefault();
      }
      keys.current.add(event.code);
      if (event.repeat) {
        return;
      }
      if (event.code === "KeyC") {
        game.crouching = !game.crouching;
      }
      if (event.code === "KeyV" && game.vehicle !== "none") {
        game.cameraMode = game.cameraMode === "bonnet" ? "chase" : "bonnet";
      }
      if (event.code === "KeyV" && game.vehicle === "none") {
        game.cameraMode = game.cameraMode === "first_person" ? "chase" : "first_person";
      }
      if (event.code === "KeyF") {
        game.toggleVehicle();
      }
      if (event.code === "KeyH") {
        game.ringBell();
      }
      if (event.code === "KeyE") {
        game.interact();
      }
      if (event.code === "Escape") {
        game.paused = !game.paused;
      }
      if (game.mode === "match") {
        if (event.code === "Digit1" || event.code === "Space") {
          game.playShot("tap");
        }
        if (event.code === "Digit2") {
          game.playShot("ground");
        }
        if (event.code === "Digit3") {
          game.playShot("loft");
        }
      }
      if (game.mode === "football3v3") {
        if (event.code === "Digit1" || event.code === "Space") {
          game.footballBeginCharge();
        }
        if (event.code === "Digit2") {
          game.footballPass();
        }
        if (event.code === "Digit3") {
          game.footballTackle();
        }
      }
      if (game.mode === "football") {
        if (event.code === "Digit1") {
          game.shootFootball(-1);
        }
        if (event.code === "Digit2" || event.code === "Space") {
          game.shootFootball(0);
        }
        if (event.code === "Digit3") {
          game.shootFootball(1);
        }
      }
    }
    function keyUp(event: KeyboardEvent): void {
      keys.current.delete(event.code);
      if (event.code === "Digit1" || event.code === "Space") {
        game.footballShoot();
      }
    }
    function clearInput(): void {
      keys.current.clear();
      touch.current.forward = 0;
      touch.current.right = 0;
      touch.current.brake = false;
    }
    const timer = window.setInterval(() => { setLevel(game.level.num); }, 200);
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearInput);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearInput);
      if (import.meta.env.DEV) {
        Object.defineProperty(window, "__game", { configurable: true, value: null });
      }
    };
  }, [game]);

  return <main className="bunk-app">
    <div className="bunk-scene" ref={wrapper} key={level}>
      {palette === null ? <div className="loading-scene">স্কুলে ঢুকছি…</div> : <GameScene game={game} keys={keys} touch={touch} palette={palette} wrapper={wrapper} />}
    </div>
    <GameHud game={game} touch={touch} onSave={persist} />
  </main>;
}
import { useEffect, useRef, useState } from "react";
import type { PointerEvent, ReactElement, RefObject } from "react";
import { ArrowRight, Bell, BookOpen, Check, CircleHelp, Coins, Eye, Footprints, Hand, Layers, Lock, Pause, Play, RotateCcw, Shield, Star, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BunkGame } from "../sim/game";
import { FIRST_LEVELS } from "../sim/levels/first-chapter";
import { CITY_PROTOTYPE } from "../sim/levels/city-prototype";
import { ALERT_LABEL, alertLevel } from "../sim/suspicion";
import { computeStars } from "../sim/progress";
import type { GameInput } from "../sim/input";
import { stickInput, STICK_RADIUS } from "../sim/input";
import type { CharId, ExcuseId } from "../sim/types";
import { FootballMatch, FOOTBALL_HALF_SECONDS } from "../sim/football-match";

const NAMES: Record<CharId, string> = { rafi: "রাফি", fatik: "ফটিক", tunu: "টুনু", motu: "বাবু", nira: "নীরা" };
const EXCUSES: Record<ExcuseId, string> = { bathroom: "বাথরুম যাব", water: "পানি খেতে যাব", stomach: "পেট ব্যথা", library: "লাইব্রেরি থেকে বই আনব", father: "বাবা গেটে এসেছেন", lab: "ল্যাবে যাব" };
const AVATARS: Record<CharId, string> = { rafi: "🏏", fatik: "💬", tunu: "🧢", motu: "💪", nira: "🗺️" };

export function bangla(value: number): string {
  return String(value).replaceAll(/\d/gu, (digit) => "০১২৩৪৫৬৭৮৯"[Number(digit)] ?? digit);
}

function timeLabel(seconds: number): string {
  return `${bangla(Math.floor(seconds / 60))}:${bangla(Math.floor(seconds % 60)).padStart(2, "০")}`;
}

interface HudProps {
  game: BunkGame;
  touch: RefObject<GameInput>;
  onSave: () => void;
}

export function GameHud({ game, touch, onSave }: HudProps): ReactElement {
  const [, refresh] = useState(0);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const marker = useRef<HTMLSpanElement>(null);
  const saveMode = useRef(game.mode);
  const savedCoins = useRef(game.save.coins);
  useEffect(() => {
    const timer = window.setInterval(() => {
      refresh((value) => value + 1);
      if (marker.current !== null) {
        marker.current.style.left = `${(game.mode === "football" ? game.football.marker : game.cricket.marker) * 100}%`;
      }
      if (saveMode.current !== game.mode) {
        saveMode.current = game.mode;
        if (game.mode === "complete") {
          onSave();
        }
      }
      if (savedCoins.current !== game.save.coins) {
        savedCoins.current = game.save.coins;
        onSave();
      }
    }, 90);
    return () => { window.clearInterval(timer); };
  }, [game, onSave]);

  const objective = game.objective();
  const meter = Math.max(game.teacherPenalty, game.wanted, ...game.guards.map((guard) => guard.meter));
  const alert = alertLevel(meter);
  const nearest = game.nearest();
  const nearbySeat = game.nearest(true);
  const seatLabel = game.seated ? "বেঞ্চ থেকে ওঠো" : "বেঞ্চে বসো";
  const interactionLabel = nearest?.seat === true && game.level.num === 1 && game.phase === "escape" && game.seated
    ? "বেঞ্চ থেকে ওঠো"
    : nearest?.label ?? "কাজ করো";
  const actionsVisible = game.mode === "play" && !game.paused;
  const dialog = game.level.dialogs[game.dialogId];
  const cricket = game.cricket;
  const stars = computeStars(game.level.starRule, game.stats);

  return <>
    <header className="bunk-header">
      <div className="bunk-brand"><div className="brand-mark"><Footprints /></div><div><h1>ক্লাস বাঙ্ক</h1><small>লাস্ট বেঞ্চ ইলেভেন</small></div></div>
      <div className="header-stats">
        <span className="header-stat"><Coins /><span>{bangla(game.save.coins)}</span></span>
        <span className="header-stat rep"><Shield /><span>সুনাম {bangla(game.save.rep)}</span></span>
        <Button variant="ghost" size="icon" title="লেভেল" aria-label="লেভেল বাছাই" onClick={() => { game.paused = true; setLevelsOpen(true); }}><Layers /></Button>
        <Button variant="ghost" size="icon" title="বিরতি" aria-label={game.paused ? "খেলা চালাও" : "বিরতি"} onClick={() => { game.paused = !game.paused; }}>{game.paused ? <Play /> : <Pause />}</Button>
      </div>
    </header>
    <div className="game-hud">
      <section className="mission-hud">
        <div className="mission-top"><span>{game.level.num === CITY_PROTOTYPE.num ? "মোবাইল সিটি স্যান্ডবক্স" : `অধ্যায় ১ · লেভেল ${bangla(game.level.num)}`}</span><span>{game.level.num === CITY_PROTOTYPE.num ? "ফ্রি রোম" : <>{game.phase === "return" ? <Bell size={12} /> : <BookOpen size={12} />} {game.phase === "return" ? timeLabel(Math.max(0, game.level.returnTime - game.returnClock)) : `ধাপ ${bangla(game.objective().index + 1)}/${bangla(game.objective().total)}`}</>}</span></div>
        <h2>{game.level.title}</h2>
        <p>{game.raceActive ? `সাইকেল রেস · চেকপয়েন্ট ${bangla(game.raceCheckpoint + 1)}/৩ · ${timeLabel(game.raceClock)}` : game.activeMission === "bike_delivery" ? "সাইড-মিশন · সাইকেলটা গলির মাথায় পৌঁছে দাও" : game.activeMission === "ball_rescue" ? "সাইড-মিশন · দেয়াল টপকে বল উদ্ধার করো" : game.level.num === CITY_PROTOTYPE.num && actionsVisible ? "বাজার, নদীঘাট ও চায়ের দোকান ঘুরে দেখো" : game.mode === "planning" ? game.level.subtitle : objective.text}</p>
        {game.level.num !== CITY_PROTOTYPE.num && <div className="mission-step">{Array.from({ length: objective.total }, (_, index) => <span key={index} className={index < objective.index ? "done" : ""} />)}</div>}
      </section>
      <MiniMap game={game} />
      {actionsVisible && game.level.num === 1 && game.player().pos.z < 4.5 && game.phase === "escape" && <div className={`teacher-status ${game.teacherWatching || game.teacherWarning ? "watching" : ""}`}>{game.teacherWatching ? "স্যার তাকাচ্ছেন — থামো!" : game.teacherWarning ? "স্যার ঘুরছেন! দ্রুত বেঞ্চে বসো!" : "স্যার বোর্ডে লিখছেন"}</div>}

      {actionsVisible && <>
        {game.cameraMode === "first_person" && <div className="camera-reticle" aria-hidden="true"><span /></div>}
        {nearest !== null && <div className="interact-label"><Button onClick={() => { game.interact(); }}><Hand />{interactionLabel}</Button></div>}
        <div className="game-toolbar">
          <div className={`suspicion-hud alert-${alert}`}><div className="label"><span><Eye size={12} /> {game.level.num === CITY_PROTOTYPE.num ? "ওয়ান্টেড" : "সন্দেহ মিটার"}</span><strong>{ALERT_LABEL[alert]} · {bangla(Math.round(meter))}%</strong></div><div className="suspicion-track"><progress max={100} value={meter} aria-label={game.level.num === CITY_PROTOTYPE.num ? "ওয়ান্টেড মিটার" : "সন্দেহ মিটার"} /></div></div>
          <div className="stamina-hud"><span>স্ট্যামিনা</span><progress max={100} value={game.stamina} aria-label="স্ট্যামিনা" /></div>
          <Joystick touch={touch} />
          <div className="party-toolbar">{game.party.map((person) => <Button key={person.id} variant="secondary" className={game.active === person.id ? "active" : ""} disabled={!person.joined} title={NAMES[person.id]} aria-label={`${NAMES[person.id]} বেছে নাও`} onClick={() => { game.active = person.id; }}>{AVATARS[person.id]}</Button>)}</div>
          <div className="action-toolbar">
            {(game.vehicle !== "none" || game.parkedVehicle !== null) && <Button variant="secondary" title={game.vehicle === "none" ? "যানবাহনে ওঠো" : "যানবাহন থেকে নামো"} aria-label={game.vehicle === "none" ? "যানবাহনে ওঠো" : "যানবাহন থেকে নামো"} onClick={() => { game.toggleVehicle(); }}><Footprints /></Button>}
            {game.vehicle !== "none" && <Button variant={touch.current.brake === true ? "default" : "secondary"} title="ব্রেক" aria-label="ব্রেক" onPointerDown={(event) => { event.preventDefault(); touch.current.brake = true; }} onPointerUp={() => { touch.current.brake = false; }} onPointerLeave={() => { touch.current.brake = false; }} onPointerCancel={() => { touch.current.brake = false; }}>ব্রেক</Button>}
            {game.vehicle !== "none" && <Button variant="secondary" title="বেল / হর্ন" aria-label="বেল বাজাও" onClick={() => { game.ringBell(); }}><Bell /></Button>}
            {game.inventory.has("stone") && <Button variant="secondary" title="ঢিল ছোড়ো" aria-label="ঢিল ছোড়ো" onClick={() => { game.useItem("stone"); }}>🪨</Button>}
            {game.inventory.has("chocolate") && <Button variant="secondary" title="চকলেট দাও" aria-label="চকলেট দাও" onClick={() => { game.useItem("chocolate"); }}>🍬</Button>}
            <Button className="crouch-button" variant={game.crouching ? "default" : "secondary"} aria-label="নিচু হও বা উঠে দাঁড়াও" aria-pressed={game.crouching} onClick={() => { game.crouching = !game.crouching; }}>{game.crouching ? "উঠে দাঁড়াও" : "নিচু হও"}</Button>
            {game.level.interactables.some((item) => item.seat === true) && <Button className="interact-button" variant="default" aria-label={seatLabel} disabled={nearbySeat === null} title={nearbySeat === null ? "বেঞ্চের কাছে যাও" : seatLabel} onClick={() => { game.interact(true); }}>{seatLabel}</Button>}
            {nearest?.seat !== true && <Button className="interact-button" variant="default" title={interactionLabel} aria-label={interactionLabel} onClick={() => { game.interact(); }}><Hand /></Button>}
          </div>
        </div>
      </>}

      {game.mode === "planning" && <section className="story-panel intro-story" role="dialog" aria-label={game.level.num === CITY_PROTOTYPE.num ? "শহর অন্বেষণ" : "ম্যাচের পরিকল্পনা"}>
        <div className="story-eyebrow"><Trophy size={15} /> {game.level.num === CITY_PROTOTYPE.num ? "পাড়ার খোলা মাঠ · ফ্রি রোম" : "মহল্লা কাপ · প্রথম পালানো"}</div>
        <h2>{game.level.num === CITY_PROTOTYPE.num ? "শহর ঘুরে দেখো" : <>মাঠে ম্যাচ আছে।<br />ক্লাসে মন নেই!</>}</h2>
        <p>{game.level.num === CITY_PROTOTYPE.num ? "চায়ের দোকান, বাড়ির গলি আর মাঠ—পাড়ার চেনা জায়গাগুলো ঘুরে দেখো।" : game.level.num === 1 ? "স্যার অঙ্ক করাচ্ছেন। বাইরে বন্ধুরা মাঠে অপেক্ষায়। ফটিক ফিসফিস করে বলল—আজই তো ম্যাচ!" : game.level.twist}</p>
        {game.level.num !== CITY_PROTOTYPE.num && <div className="planning-team">{game.level.team.map((id) => <div className="planning-person" key={id}><span>{AVATARS[id]}</span>{NAMES[id]}</div>)}</div>}
        <div className="intro-hint">🕹️ জয়স্টিক টেনে হাঁটো · হাতের বোতামে কাজ করো</div>
        <div className="dialog-actions"><Button onClick={() => { game.begin(); }}>{game.level.num === CITY_PROTOTYPE.num ? "পাড়ায় ঘুরতে চলো" : "চলো, পরিকল্পনা করি"} <ArrowRight /></Button><Button variant="ghost" onClick={() => { setHelpOpen(true); }}>কীভাবে খেলব? <CircleHelp /></Button></div>
      </section>}

      {game.mode === "dialog" && <section className="story-panel" role="dialog" aria-label="বন্ধুর কথা">
        <div className="story-eyebrow">💬 {dialog?.speaker === "fatik" ? "ফটিক" : dialog?.speaker === "nira" ? "নীরা" : dialog?.speaker === "motu" ? "বাবু" : dialog?.speaker}</div>
        <p>{dialog?.text}</p><div className="dialog-actions">{dialog?.choices === undefined ? <Button onClick={() => { game.chooseDialog(null); }}>চলো! <ArrowRight /></Button> : dialog.choices.map((choice) => <Button key={choice.label} variant="outline" onClick={() => { game.chooseDialog(choice); }}>{choice.label} <ArrowRight /></Button>)}</div>
      </section>}

      {game.mode === "excuse" && <section className="story-panel" role="dialog" aria-label="অজুহাত বাছাই"><div className="story-eyebrow"><BookOpen size={15} /> স্যারের অনুমতি</div><h2>স্যার, একটু যাব?</h2><div className="dialog-actions">{game.level.excuses.map((excuse) => <Button key={excuse} variant="outline" onClick={() => { game.chooseExcuse(excuse); }}>{EXCUSES[excuse]} <ArrowRight /></Button>)}</div></section>}

      {game.mode === "acting" && <section className="story-panel" role="dialog" aria-label="ছোট চ্যালেঞ্জ"><div className="story-eyebrow">পেটব্যথার অভিনয়</div><h2>উফ্, পেট ব্যথা!</h2><p>স্যার: এত ব্যথা? আচ্ছা, অফিসে যাও।</p><div className="dialog-actions"><Button onClick={() => { game.tapActing(); }}>{`অভিনয় ${bangla(game.taps)}/৮`} <Footprints /></Button></div></section>}



      {game.mode === "match" && <section className="cricket-panel" role="dialog" aria-label="ক্রিকেট ম্যাচ" onPointerDown={(event) => { touch.current.forward = 0; touch.current.right = 0; if (event.target === event.currentTarget) { game.playShot("tap"); } }}>
        <div className="scoreboard"><div><small>{game.level.num === 6 ? `${bangla(cricket.innings)}য় ইনিংস · ${cricket.bowling ? "প্রতিপক্ষ" : "লাস্ট বেঞ্চ ইলেভেন"}` : "লাস্ট বেঞ্চ ইলেভেন"}</small><strong>{bangla(cricket.bowling ? cricket.defendRuns : cricket.runs)}/{bangla(cricket.wickets)}</strong></div><div><small>{cricket.bowling ? "লক্ষ্য" : `লক্ষ্য ${bangla(Math.max(6, game.level.match.target - cricket.retries * 2))}`}</small><strong>{cricket.bowling ? bangla(Math.max(0, (game.level.num === 6 ? 6 : game.level.match.bowlingDefend?.balls ?? 4) - cricket.defendBalls)) : bangla(Math.max(0, (game.level.num === 6 ? 6 : game.level.match.balls) - cricket.ball))} <small>বল বাকি</small></strong></div></div>
        <div className="cricket-result">{cricket.result}</div>
        {!cricket.finished && cricket.event === "" && <><div className="timing-bar"><span ref={marker} className="timing-marker" /></div><div className="shot-buttons"><Button variant="outline" disabled={cricket.cooldown > 0} onClick={() => { game.playShot("tap"); }}>{cricket.bowling ? "ফাস্ট বল" : "সিঙ্গেল"}</Button><Button variant="secondary" disabled={cricket.cooldown > 0} onClick={() => { game.playShot("ground"); }}>{cricket.bowling ? "গুড লেংথ" : "চার"}</Button><Button disabled={cricket.cooldown > 0} onClick={() => { game.playShot("loft"); }}>{cricket.bowling ? "স্পিন" : "ছক্কা"}</Button></div>{game.level.match.switchBatsman === true && <Button variant="ghost" onClick={() => { cricket.batter = cricket.batter === "rafi" ? "motu" : "rafi"; }}>ব্যাটসম্যান: {cricket.batter === "rafi" ? "রাফি" : "বাবু"}</Button>}</>}
        {cricket.event !== "" && <div className="dialog-actions"><p>{cricket.event}</p><Button onClick={() => { cricket.event = ""; }}>{cricket.event.includes("ফোন") ? "কল কেটে দাও" : "ঝোপে লুকাও"} <Hand /></Button></div>}
        {cricket.finished && <div className="dialog-actions"><p>{cricket.won ? "জিতে গেছি! এবার ঘণ্টার আগে ফিরি।" : "ম্যাচ হারলেও অভিযান শেষ নয়।"}</p>{!cricket.won && <Button onClick={() => { cricket.retries += 1; game.startMatch(); }}>সহজ লক্ষ্য নিয়ে আবার <RotateCcw /></Button>}<Button variant={cricket.won ? "default" : "outline"} onClick={() => { game.returnToClass(); }}>ক্লাসে ফেরো <ArrowRight /></Button></div>}
      </section>}

      {game.mode === "football" && <>
        <section className="football-score" aria-label="ফুটবল স্কোর">
          <strong>{bangla(game.football.goals)} – {bangla(game.football.opponentGoals)}</strong>
          <span>{bangla(game.football.halfNumber)} অর্ধ · {timeLabel(Math.max(0, FOOTBALL_HALF_SECONDS * 2 - game.football.clock))}</span>
          <p role="status">{game.football.result}</p>
        </section>
        {!game.football.finished && <div className="football-controls">
          <Joystick touch={touch} />
          <div className="football-actions">
            <progress max={1} value={game.football.power} aria-label="শটের শক্তি" />
            <progress max={100} value={game.football.players[game.football.active]?.stamina ?? 0} aria-label="ফুটবল স্ট্যামিনা" />
            <div className="shot-buttons">
              <Button variant="secondary" onClick={() => { if (!game.paused) { game.football.pass(); } }}>পাস</Button>
              <Button variant="secondary" onClick={() => { if (!game.paused) { game.football.pass(true); } }}>থ্রু পাস</Button>
              <Button onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); if (!game.paused) { game.football.charging = true; } }} onPointerUp={() => { game.shootFootball(0); }} onPointerCancel={() => { game.football.charging = false; game.football.power = 0; }} onKeyDown={(event) => { if (event.key === "Enter") { game.shootFootball(0); } }}>শট</Button>
              <Button variant="outline" onClick={() => { if (!game.paused) { game.football.tackle(); } }}>ট্যাকল</Button>
              <Button variant="outline" onClick={() => { if (!game.paused) { game.football.switchPlayer(); } }}>খেলোয়াড় বদলাও</Button>
              <Button variant="outline" onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); touch.current.run = true; }} onPointerUp={() => { touch.current.run = false; }} onPointerCancel={() => { touch.current.run = false; }}>দৌড়</Button>
            </div>
          </div>
        </div>}
        <div className="football-exit">{game.football.finished && <Button onClick={() => { game.football = new FootballMatch(); }}>আবার খেলো<RotateCcw /></Button>}<Button variant="ghost" onClick={() => { touch.current.forward = 0; touch.current.right = 0; touch.current.run = false; game.leaveFootball(); }}>মাঠে ফিরো<X /></Button></div>
      </>}
      {game.mode === "carrom" && <section className="cricket-panel" role="dialog" aria-label="ক্যারম খেলা">
        <div className="story-eyebrow">চায়ের টং · ক্যারম</div>
        <div className="scoreboard"><div><small>পকেটে গুটি</small><strong>{bangla(game.carrom.score)}/৩</strong></div><div><small>স্ট্রাইক</small><strong>{bangla(game.carrom.shots)}/৮</strong></div></div>
        <div className="cricket-result" role="status">{game.carrom.result}</div>
        <div className="carrom-board" aria-label="ক্যারম বোর্ড"><span /><span /><span /><span /><i /><i /><i /></div>
        {(game.carrom.score < 3 && game.carrom.shots < 8) && <div className="shot-buttons"><Button variant="outline" onClick={() => { game.strikeCarrom(-1); }}>বাঁ পকেট</Button><Button variant="secondary" onClick={() => { game.strikeCarrom(0); }}>সোজা স্ট্রাইক</Button><Button onClick={() => { game.strikeCarrom(1); }}>ডান পকেট</Button></div>}
        <div className="dialog-actions">{(game.carrom.score >= 3 || game.carrom.shots >= 8) && <Button onClick={() => { game.carrom = { score: 0, shots: 0, result: "পকেটে গুটি ফেলো!" }; }}>আবার খেলো<RotateCcw /></Button>}<Button variant="ghost" onClick={() => { game.leaveCarrom(); }}>খেলা ছাড়ো<X /></Button></div>
      </section>}
      {game.mode === "ferry" && <section className="story-panel" role="dialog" aria-label="খেয়া নৌকা">
        <div className="story-eyebrow">নদীর ঘাট · খেয়া</div><h2>নদী পার হবে?</h2><p>খেয়া ভাড়া ৫ কয়েন। ওপারের ঘাটে নামিয়ে দেবে।</p>
        <div className="dialog-actions"><Button onClick={() => { game.crossFerry(); }}>খেয়ায় ওঠো · ৫ কয়েন<ArrowRight /></Button><Button variant="ghost" onClick={() => { game.leaveFerry(); }}>এখন নয়<X /></Button></div>
      </section>}
      {game.mode === "complete" && <section className="story-panel" role="dialog" aria-label="লেভেল সম্পন্ন"><div className="story-eyebrow"><Check size={15} /> ঘণ্টার আগেই ফিরে এসেছ!</div><h2>স্যার কিছুই টের পাননি।</h2><div className="star-rewards">{stars.map((earned, index) => <Star key={index} fill={earned ? "currentColor" : "none"} />)}</div><p>+{bangla(game.level.coins)} কয়েন · আনলক: {game.level.unlock}{game.level.num === 4 ? "\nজব্বার স্যার ব্যাজ কুড়িয়ে বললেন: খেলা শুরু।" : ""}</p><div className="dialog-actions">{game.level.num < 5 && <Button onClick={() => { game.loadLevel(game.level.num + 1); }}>পরের লেভেল <ArrowRight /></Button>}<Button variant="outline" onClick={() => { game.loadLevel(game.level.num); }}>আবার খেলো <RotateCcw /></Button></div></section>}
      {game.mode === "failed" && <section className="story-panel" role="dialog" aria-label="সময় শেষ"><div className="story-eyebrow"><Bell size={15} /> ঘণ্টা পড়ে গেছে</div><h2>বেঞ্চটা খালি কেন?</h2><p>স্যার নাম ডাকছেন। এবার আরও দ্রুত ফেরার রাস্তা খুঁজতে হবে।</p><div className="dialog-actions"><Button onClick={() => { game.loadLevel(game.level.num); }}>আবার চেষ্টা <RotateCcw /></Button></div></section>}
      {game.caughtFlash > 0 && <div className="caught-flash" role="alert">ধরা পড়েছ!</div>}
      {game.messageTime > 0 && (game.mode === "play" || game.mode === "match") && <div className="game-toast" role="status">{game.message}</div>}

      {game.paused && !levelsOpen && !helpOpen && <div className="level-overlay"><section className="level-panel" role="dialog" aria-label="বিরতি"><header><h2>একটু বিরতি</h2><Button variant="ghost" size="icon" aria-label="খেলা চালাও" onClick={() => { game.paused = false; }}><X /></Button></header><div className="dialog-actions"><Button onClick={() => { game.paused = false; }}>খেলা চালাও <Play /></Button><Button variant="outline" onClick={() => { game.loadLevel(game.level.num); }}>লেভেল আবার শুরু <RotateCcw /></Button></div></section></div>}
      {levelsOpen && <div className="level-overlay"><section className="level-panel" role="dialog" aria-label="লেভেল তালিকা"><header><h2>প্রথম পালানো</h2><Button variant="ghost" size="icon" aria-label="লেভেল তালিকা বন্ধ" onClick={() => { game.paused = false; setLevelsOpen(false); }}><X /></Button></header><div className="level-list">{FIRST_LEVELS.map((level) => <Button key={level.num} variant="outline" disabled={level.num > game.save.unlocked} onClick={() => { game.loadLevel(level.num); setLevelsOpen(false); }}><span className="level-number">{bangla(level.num)}</span><span className="level-info">{level.title}<small>{level.subtitle}</small></span>{level.num > game.save.unlocked ? <Lock /> : <span className="level-stars">{(game.save.stars[String(level.num)] ?? [false, false, false]).map((earned, index) => <Star key={index} fill={earned ? "currentColor" : "none"} />)}</span>}</Button>)}</div><h3>স্যান্ডবক্স</h3><div className="level-list"><Button variant="outline" onClick={() => { game.loadLevel(CITY_PROTOTYPE.num); setLevelsOpen(false); }}><span className="level-number">🏙️</span><span className="level-info">{CITY_PROTOTYPE.title}<small>{CITY_PROTOTYPE.subtitle}</small></span></Button></div></section></div>}
      {helpOpen && <div className="level-overlay"><section className="level-panel" role="dialog" aria-label="কন্ট্রোল"><header><h2>কীভাবে খেলবে</h2><Button variant="ghost" size="icon" aria-label="কন্ট্রোল বন্ধ" onClick={() => { setHelpOpen(false); }}><X /></Button></header><p>হাঁটা: জয়স্টিক টানো বা W A S D / তীরচিহ্ন চাপো</p><p>দৌড়: Shift চাপো বা জয়স্টিক পুরোটা টানো · খাবার খেলে স্ট্যামিনা ফেরে</p><p>লুকানো: নিচু হও বোতাম চাপো · বেঞ্চ বা ভ্যানের কাছে হাতের বোতাম চাপো</p><p>দরজা, দেয়াল, জিনিস: E চাপো বা হাতের বোতাম ট্যাপ করো</p><p>সাইকেল: F / ওঠা-নামার বোতাম · ব্রেক: Space / ব্রেক বোতাম · বেল/হর্ন: H</p><p>ক্রিকেট: ১ সিঙ্গেল · ২ চার · ৩ ছক্কা · ক্যারম/খেয়া: পর্দার বোতাম</p><p>বিরতি: Escape</p></section></div>}
    </div>
  </>;
}

function MiniMap({ game }: { game: BunkGame }): ReactElement {
  const target = game.objective().target;
  return <div className="minimap" aria-label="স্কুলের ম্যাপ"><svg viewBox={`0 0 ${game.level.width} ${game.level.height}`}>
    {game.level.zones.map((zone) => <rect key={zone.label} x={zone.rect.x0} y={zone.rect.z0} width={zone.rect.x1 - zone.rect.x0} height={zone.rect.z1 - zone.rect.z0} className={zone.kind === "grass" || zone.kind === "field" ? "map-grass" : zone.kind === "alley" ? "map-road" : "map-floor"} />)}
    {game.level.barriers.filter((barrier) => barrier.openFlag === undefined || !game.flags.has(barrier.openFlag)).map((barrier) => <rect key={barrier.id} x={barrier.rect.x0} y={barrier.rect.z0} width={barrier.rect.x1 - barrier.rect.x0} height={barrier.rect.z1 - barrier.rect.z0} className="map-wall" />)}
    {game.guards.filter((guard) => !guard.away && (guard.def.activeFlag === undefined || game.flags.has(guard.def.activeFlag))).map((guard) => <g key={guard.def.id}><path className="map-cone" d={`M ${guard.pos.x} ${guard.pos.z} l ${Math.sin(guard.yaw - 0.6) * 3} ${Math.cos(guard.yaw - 0.6) * 3} L ${guard.pos.x + Math.sin(guard.yaw + 0.6) * 3} ${guard.pos.z + Math.cos(guard.yaw + 0.6) * 3} Z`} /><circle className="map-guard" cx={guard.pos.x} cy={guard.pos.z} r={0.3} /></g>)}
    {target !== null && <circle className="map-target" cx={target.x} cy={target.z} r={0.45} />}
    <circle className="map-player" cx={game.player().pos.x} cy={game.player().pos.z} r={0.4} />
  </svg></div>;
}

function Joystick({ touch }: { touch: RefObject<GameInput> }): ReactElement {
  const stick = useRef<HTMLDivElement>(null);
  const pointer = useRef<number | null>(null);
  function move(event: PointerEvent<HTMLDivElement>): void {
    if (pointer.current !== event.pointerId) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    const length = Math.hypot(x, y);
    const scale = Math.min(1, STICK_RADIUS / Math.max(1, length));
    const next = stickInput(x, y);
    touch.current.right = next.right;
    touch.current.forward = next.forward;
    touch.current.run = next.run;
    if (stick.current !== null) {
      stick.current.style.transform = `translate(${x * scale}px, ${y * scale}px)`;
    }
  }
  function release(): void {
    pointer.current = null;
    touch.current.forward = 0;
    touch.current.right = 0;
    touch.current.run = false;
    if (stick.current !== null) {
      stick.current.style.transform = "translate(0, 0)";
    }
  }
  return <div className="joystick" aria-label="হাঁটার জয়স্টিক" onPointerDown={(event) => { if (pointer.current === null) { pointer.current = event.pointerId; event.currentTarget.setPointerCapture(event.pointerId); move(event); } }} onPointerMove={move} onPointerUp={release} onPointerCancel={release}><span className="joystick-down">▼ পেছনে</span><div ref={stick} className="joystick-stick" /></div>;
}
import type { ReactElement } from "react";
import { ArrowRight, Hand, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { BunkGame } from "../sim/game";

export function FootballHud({ game }: { game: BunkGame }): ReactElement {
  const match = game.footballMatch;
  const charge = match.state.charge;
  return (
    <section className="cricket-panel football-hud" role="dialog" aria-label="৩ বনাম ৩ ফুটবল">
      <div className="scoreboard">
        <div><small>নীল দল</small><strong>{String(match.state.blueScore)}</strong></div>
        <div><small>{Math.floor(match.state.seconds / 60)}:{String(Math.floor(match.state.seconds % 60)).padStart(2, "0")}</small><strong>৩ বনাম ৩</strong></div>
        <div><small>লাল দল</small><strong>{String(match.state.redScore)}</strong></div>
      </div>
      <div className="cricket-result" role="status">{match.state.result}</div>
      <div className="timing-bar"><span className="timing-marker" style={{ left: `${charge}%` }} /></div>
      <div className="shot-buttons">
        <Button onPointerDown={() => { game.footballBeginCharge(); }} onPointerUp={() => { game.footballShoot(); }} onPointerCancel={() => { game.footballShoot(); }}><Zap />শট</Button>
        <Button variant="secondary" onClick={() => { game.footballPass(); }}><ArrowRight />পাস</Button>
        <Button variant="outline" onClick={() => { game.footballTackle(); }}><Hand />ট্যাকল</Button>
        <Button variant="secondary" onClick={() => { game.stamina = Math.max(0, game.stamina - 8); }}><Zap />স্প্রিন্ট</Button>
        <Button variant="ghost" onClick={() => { game.mode = "play"; }}>বাইরে যাও</Button>
      </div>
      <svg className="football-radar" viewBox="0 0 180 120" aria-label="ফুটবল রাডার">
        <rect x="10" y="10" width="160" height="100" fill="#769768" stroke="#e8eddf" strokeWidth="2" />
        {match.teammates.map((player) => <circle key={player.id} cx={90 + player.position.x * 12} cy={60 + player.position.z * 5} r="4" fill="#4a91bd" />)}
        {match.opponents.map((player) => <circle key={player.id} cx={90 + player.position.x * 12} cy={60 + player.position.z * 5} r="4" fill="#c75d50" />)}
        <circle cx={90 + match.player.position.x * 12} cy={60 + match.player.position.z * 5} r="5" fill="#f3cf67" />
        <circle cx={90 + match.ball.position.x * 12} cy={60 + match.ball.position.z * 5} r="3" fill="#f7f2e7" />
      </svg>
    </section>
  );
}

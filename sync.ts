import { burst, goalColors, updateEffects, W } from "./engine";
import type { Actor, Game, GameEvent, Keeper, Phase, Side } from "./engine";
import type { Mood } from "./face";

/**
 * Online la partita la calcola solo chi ha creato la stanza; l'altro riceve delle "fotografie".
 * L'ospite vede tutto specchiato, così anche lui è a sinistra e attacca verso destra.
 */

const PHASES: Phase[] = ["kickoff", "play", "goal", "out", "end"];
const TONES = ["neutral", "me", "cpu"] as const;
const MOODS: Mood[] = ["normal", "happy", "sad", "effort"];

export interface Snap {
  t: "s";
  /** numero della partita: scarta le fotografie di quella precedente */
  m: number;
  /** orologio di gioco di chi ospita */
  c: number;
  /** giocatori (chi ospita, ospite): x y vx vy calcio scivolata ricarica stordito energia pronto umore verso */
  a: [number[], number[]];
  /** portieri: x y braccia stordito umore */
  k: [number[], number[]];
  /** palla: x y vx vy rotazione fuoco */
  b: number[];
  /** gol chi ospita, gol ospite, tempo, golden gol, fase */
  q: number[];
  /** annuncio: titolo, testo, tono, secondi rimasti */
  n: [string, string, number, number] | null;
  e: GameEvent[];
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const r3 = (v: number) => Math.round(v * 1000) / 1000;

const packActor = (a: Actor): number[] => [
  r1(a.x), r1(a.y), r1(a.vx), r1(a.vy), r3(a.kick), r3(a.slide), r3(a.slideCd), r3(a.stun), r3(a.energy), r3(a.armed),
  MOODS.indexOf(a.mood), a.slideDir,
];
const packKeeper = (k: Keeper): number[] => [r1(k.x), r1(k.y), r3(k.reach), r3(k.stun), MOODS.indexOf(k.mood)];

export function packSnap(g: Game, match: number, events: GameEvent[]): Snap {
  const b = g.ball;
  return {
    t: "s",
    m: match,
    c: r3(g.clock),
    a: [packActor(g.actors.me), packActor(g.actors.cpu)],
    k: [packKeeper(g.keepers.me), packKeeper(g.keepers.cpu)],
    b: [r1(b.x), r1(b.y), r1(b.vx), r1(b.vy), r3(b.spin), r3(b.fire)],
    q: [g.score.me, g.score.cpu, r3(g.time), g.golden ? 1 : 0, PHASES.indexOf(g.phase)],
    n: g.banner ? [g.banner.title, g.banner.sub, TONES.indexOf(g.banner.tone), r3(g.banner.until - g.clock)] : null,
    e: events,
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function applyActor(d: Actor, p: number[], q: number[], t: number) {
  // salto netto (ripartenze): niente scia tra le due posizioni
  const u = Math.abs(q[0] - p[0]) > 110 ? 1 : t;
  d.x = W - lerp(p[0], q[0], u);
  d.y = lerp(p[1], q[1], u);
  d.vx = -lerp(p[2], q[2], u);
  d.vy = lerp(p[3], q[3], u);
  d.kick = q[4];
  d.slide = q[5];
  d.slideCd = q[6];
  d.stun = q[7];
  d.energy = q[8];
  d.armed = q[9];
  d.mood = MOODS[q[10]];
  d.slideDir = -q[11];
}

function applyKeeper(d: Keeper, p: number[], q: number[], t: number) {
  d.x = W - lerp(p[0], q[0], t);
  d.y = lerp(p[1], q[1], t);
  d.reach = q[2];
  d.stun = q[3];
  d.mood = MOODS[q[4]];
}

const flip = (tone: number): Side | "neutral" => (tone === 1 ? "cpu" : tone === 2 ? "me" : "neutral");

/** Ritardo di visione: assorbe gli sbalzi della rete senza che si noti nei comandi. */
const DELAY = 0.05;

/** Riproduce in modo fluido la partita calcolata dall'altro browser. */
export class Playback {
  private buf: Snap[] = [];
  private pt = -1;

  push(s: Snap, view: Game) {
    this.buf.push(s);
    if (this.buf.length > 60) this.buf.shift();
    const x = W - s.b[0];
    for (const ev of s.e) {
      view.events.push(ev);
      if (ev === "goal" && s.n && s.n[2] !== 0) {
        const scorer = flip(s.n[2]) as Side;
        burst(view, "goal", scorer === "me" ? W - 116 : 116, 470, goalColors(view, scorer));
        view.shake = 1;
      } else if (ev === "super") {
        burst(view, "super", x, s.b[1], ["#ff7a1a", "#ffd21f", "#ff3d5a", "#ffffff"]);
        view.shake = 0.7;
      } else if (ev === "tackle") {
        burst(view, "hit", x, s.b[1], ["#ffffff", "#ffd21f"]);
        view.shake = Math.max(view.shake, 0.4);
      } else if (ev === "kick" || ev === "head" || ev === "save") {
        burst(view, "hit", x, s.b[1], ["#ffffff", "#ffe680"]);
      }
    }
  }

  advance(view: Game, dt: number) {
    view.clock += dt;
    updateEffects(view, dt);
    const buf = this.buf;
    if (buf.length === 0) return;
    const latest = buf[buf.length - 1];
    const target = latest.c - DELAY;
    if (this.pt < 0 || Math.abs(this.pt - target) > 0.35) this.pt = target;
    else this.pt += dt + (target - this.pt - dt) * 0.08;
    if (this.pt > latest.c) this.pt = latest.c;

    while (buf.length > 2 && buf[1].c <= this.pt) buf.shift();
    const p = buf[0];
    const q = buf[1] ?? p;
    const t = q.c > p.c ? Math.max(0, Math.min(1, (this.pt - p.c) / (q.c - p.c))) : 1;

    applyActor(view.actors.cpu, p.a[0], q.a[0], t);
    applyActor(view.actors.me, p.a[1], q.a[1], t);
    applyKeeper(view.keepers.cpu, p.k[0], q.k[0], t);
    applyKeeper(view.keepers.me, p.k[1], q.k[1], t);
    const b = view.ball;
    const u = Math.hypot(q.b[0] - p.b[0], q.b[1] - p.b[1]) > 170 ? 1 : t;
    b.x = W - lerp(p.b[0], q.b[0], u);
    b.y = lerp(p.b[1], q.b[1], u);
    b.vx = -q.b[2];
    b.vy = q.b[3];
    b.spin = -lerp(p.b[4], q.b[4], u);
    b.fire = q.b[5];
    view.score.cpu = q.q[0];
    view.score.me = q.q[1];
    view.time = q.q[2];
    view.golden = q.q[3] === 1;
    view.phase = PHASES[q.q[4]];
    view.banner = q.n ? { title: q.n[0], sub: q.n[1], tone: flip(q.n[2]), until: view.clock + q.n[3] } : null;
  }
}

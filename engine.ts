import type { Mood } from "./face";
import type { KeeperDef, Kit, Kits, PlayerDef } from "./players";

/**
 * Partita vista di lato: due testoni, due portieri, una palla che rimbalza.
 * "me" difende la porta di sinistra e attacca verso destra, "cpu" il contrario.
 */

export type Side = "me" | "cpu";
export type Difficulty = "facile" | "normale" | "difficile";
export type MatchMode = Difficulty | "online";
export type Phase = "kickoff" | "play" | "goal" | "out" | "end";
export type GameEvent =
  | "kick" | "super" | "ready" | "head" | "bounce" | "jump" | "slide" | "tackle" | "save" | "post" | "whistle" | "goal" | "end";

/* ---------- Misure del campo ---------- */
export const W = 1280;
export const GROUND = 560;
export const GOAL_W = 96;
export const GOAL_H = 216;
export const BAR = GROUND - GOAL_H;
export const BR = 20;
export const HEAD_R = 41;
/** altezza del centro della testa da terra */
export const HEAD_H = 88;
export const KEEPER_HEAD_H = 80;
export const DURATION = 90;

const BALL_G = 1250;
const BODY_G = 2350;
const JUMP = 830;
const POST_R = 8;
const MAX_BALL = 1500;
const SLIDE_TIME = 0.28;
const KICK_TIME = 0.26;
/** secondi in cui il super tiro resta pronto */
export const ARMED_TIME = 6;

export interface Actor {
  side: Side;
  def: PlayerDef;
  kit: Kit;
  /** verso in cui attacca: 1 destra, -1 sinistra */
  dir: 1 | -1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  kick: number;
  kickCd: number;
  kickHit: boolean;
  slide: number;
  slideDir: number;
  slideCd: number;
  slideCdMax: number;
  stun: number;
  /** carica del super tiro, da 0 a 1 */
  energy: number;
  armed: number;
  mood: Mood;
  moodT: number;
  touchCd: number;
  speed: number;
  power: number;
  accuracy: number;
  control: number;
  slideSpeed: number;
  prevKick: boolean;
  prevDefend: boolean;
  prevSuper: boolean;
}

export interface Keeper {
  side: Side;
  def: KeeperDef;
  kit: Kit;
  dir: 1 | -1;
  x: number;
  y: number;
  vy: number;
  home: number;
  /** braccia alzate: tempo rimasto */
  reach: number;
  stun: number;
  cd: number;
  mood: Mood;
  moodT: number;
  reflex: number;
  jump: number;
  thinkT: number;
  tx: number;
}

export interface Ball {
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  /** palla infuocata: tempo rimasto */
  fire: number;
  lastTouch: Side;
}

export interface Banner {
  title: string;
  sub: string;
  tone: Side | "neutral";
  until: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  life: number;
  max: number;
  color: string;
  size: number;
  round: boolean;
}

export interface Input {
  mx: number;
  jump: boolean;
  kick: boolean;
  defend: boolean;
  power: boolean;
}

export const NO_INPUT: Input = { mx: 0, jump: false, kick: false, defend: false, power: false };

export interface Bot {
  think: number;
  noise: number;
  speed: number;
  kick: number;
  jump: number;
  slide: number;
  power: number;
}

export interface Brain {
  t: number;
  tx: number;
  jump: boolean;
  kick: boolean;
  defend: boolean;
  power: boolean;
}

export const newBrain = (): Brain => ({ t: 0, tx: W / 2, jump: false, kick: false, defend: false, power: false });

interface Level {
  bot: Bot;
  /** moltiplicatori dei riflessi: tuo portiere e portiere avversario (più alto = più lento) */
  myKeeper: number;
  cpuKeeper: number;
}

const LEVELS: Record<MatchMode, Level> = {
  facile: { bot: { think: 0.32, noise: 52, speed: 0.72, kick: 0.5, jump: 0.45, slide: 0.05, power: 0.15 }, myKeeper: 0.8, cpuKeeper: 1.7 },
  normale: { bot: { think: 0.2, noise: 30, speed: 0.86, kick: 0.7, jump: 0.65, slide: 0.15, power: 0.4 }, myKeeper: 1, cpuKeeper: 1.2 },
  difficile: { bot: { think: 0.11, noise: 14, speed: 0.98, kick: 0.9, jump: 0.85, slide: 0.3, power: 0.7 }, myKeeper: 1.1, cpuKeeper: 0.9 },
  online: { bot: { think: 1, noise: 0, speed: 0, kick: 0, jump: 0, slide: 0, power: 0 }, myKeeper: 1, cpuKeeper: 1 },
};

export interface Game {
  actors: Record<Side, Actor>;
  keepers: Record<Side, Keeper>;
  ball: Ball;
  score: Record<Side, number>;
  time: number;
  golden: boolean;
  /** secondi giocati al golden gol: i portieri si stancano, così la partita finisce sempre */
  goldenT: number;
  phase: Phase;
  phaseT: number;
  nextKickoff: Side | null;
  banner: Banner | null;
  clock: number;
  stillT: number;
  /** secondi dall'ultimo tiro o colpo di testa: i portieri reagiscono con un po' di ritardo */
  shotT: number;
  shotBy: Side;
  shake: number;
  events: GameEvent[];
  particles: Particle[];
  trail: Array<{ x: number; y: number }>;
  reducedMotion: boolean;
  level: Level;
  brain: Brain;
}

/* ---------- Utilità ---------- */
const SIDES: Side[] = ["me", "cpu"];
const other = (s: Side): Side => (s === "me" ? "cpu" : "me");
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const norm = (v: number, a: number, b: number) => clamp((v - a) / (b - a), 0, 1);
const approach = (v: number, target: number, d: number) => (v < target ? Math.min(target, v + d) : Math.max(target, v - d));

function makeActor(side: Side, def: PlayerDef, kit: Kit): Actor {
  const dif = norm(def.dif, 25, 97);
  return {
    side,
    def,
    kit,
    dir: side === "me" ? 1 : -1,
    x: 0,
    y: GROUND,
    vx: 0,
    vy: 0,
    grounded: true,
    kick: 0,
    kickCd: 0,
    kickHit: false,
    slide: 0,
    slideDir: 1,
    slideCd: 0,
    slideCdMax: lerp(2.1, 1.15, dif),
    stun: 0,
    energy: 0.15,
    armed: 0,
    mood: "normal",
    moodT: 0,
    touchCd: 0,
    speed: lerp(330, 455, norm(def.vel, 58, 98)),
    power: lerp(770, 1080, norm(def.tir, 42, 97)),
    accuracy: lerp(0.15, 0.025, norm(def.tir, 42, 97)),
    control: norm(def.dri, 62, 98),
    slideSpeed: lerp(640, 800, dif),
    prevKick: false,
    prevDefend: false,
    prevSuper: false,
  };
}

function makeKeeper(side: Side, def: KeeperDef, kit: Kit): Keeper {
  const home = side === "me" ? GOAL_W + 34 : W - GOAL_W - 34;
  return {
    side,
    def,
    kit,
    dir: side === "me" ? 1 : -1,
    x: home,
    y: GROUND,
    vy: 0,
    home,
    reach: 0,
    stun: 0,
    cd: 0,
    mood: "normal",
    moodT: 0,
    reflex: norm(def.rif, 74, 96),
    jump: lerp(600, 760, norm(def.sal, 70, 96)),
    thinkT: 0,
    tx: home,
  };
}

export interface GameOptions {
  me: PlayerDef;
  cpu: PlayerDef;
  meGk: KeeperDef;
  cpuGk: KeeperDef;
  kits: Kits;
  mode: MatchMode;
  duration?: number;
  reducedMotion?: boolean;
}

export function createGame(o: GameOptions): Game {
  const g: Game = {
    actors: { me: makeActor("me", o.me, o.kits.me), cpu: makeActor("cpu", o.cpu, o.kits.cpu) },
    keepers: { me: makeKeeper("me", o.meGk, o.kits.meGk), cpu: makeKeeper("cpu", o.cpuGk, o.kits.cpuGk) },
    ball: { x: W / 2, y: 205, vx: 0, vy: 0, spin: 0, fire: 0, lastTouch: "me" },
    score: { me: 0, cpu: 0 },
    time: o.duration ?? DURATION,
    golden: false,
    goldenT: 0,
    phase: "kickoff",
    phaseT: 0,
    nextKickoff: null,
    banner: null,
    clock: 0,
    stillT: 0,
    shotT: 9,
    shotBy: "me",
    shake: 0,
    events: [],
    particles: [],
    trail: [],
    reducedMotion: !!o.reducedMotion,
    level: LEVELS[o.mode],
    brain: newBrain(),
  };
  setupKickoff(g, null);
  return g;
}

/* ---------- Effetti (usati anche da chi guarda la partita online) ---------- */
export function burst(g: Game, kind: "goal" | "super" | "hit" | "dust", x: number, y: number, colors: string[]) {
  if (g.reducedMotion) return;
  const count = { goal: 90, super: 26, hit: 14, dust: 7 }[kind];
  for (let i = 0; i < count; i++) {
    const ang = kind === "goal" ? -Math.PI / 2 + (Math.random() - 0.5) * 2.4 : Math.random() * Math.PI * 2;
    const sp = { goal: 260 + Math.random() * 720, super: 120 + Math.random() * 380, hit: 90 + Math.random() * 260, dust: 30 + Math.random() * 90 }[kind];
    const life = kind === "goal" ? 1.3 + Math.random() * 1.2 : 0.3 + Math.random() * 0.35;
    g.particles.push({
      x,
      y,
      vx: Math.cos(ang) * sp,
      vy: Math.sin(ang) * sp - (kind === "dust" ? 50 : 0),
      g: kind === "goal" ? 520 : kind === "dust" ? -40 : 500,
      life,
      max: life,
      color: colors[i % colors.length],
      size: kind === "goal" ? 6 + Math.random() * 7 : kind === "dust" ? 6 + Math.random() * 8 : 4 + Math.random() * 6,
      round: kind !== "goal",
    });
  }
}

export function updateEffects(g: Game, dt: number) {
  g.shake = Math.max(0, g.shake - dt * 2.6);
  if (g.particles.length) {
    for (const p of g.particles) {
      p.life -= dt;
      p.vy += p.g * dt;
      p.vx *= Math.exp(-1.6 * dt);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > GROUND + 14 && p.vy > 0) p.vy *= -0.25;
    }
    g.particles = g.particles.filter((p) => p.life > 0);
  }
  const b = g.ball;
  g.trail.push({ x: b.x, y: b.y });
  if (g.trail.length > 14) g.trail.shift();
}

export function goalColors(g: Game, scorer: Side): string[] {
  const kit = g.actors[scorer].kit;
  return [kit.primary, kit.trim, "#ffd21f", "#ffffff", "#ff4f7b", "#3ad7ff"];
}

/* ---------- Ripartenze ---------- */
function rest(g: Game) {
  for (const s of SIDES) {
    const a = g.actors[s];
    Object.assign(a, { y: GROUND, vx: 0, vy: 0, grounded: true, kick: 0, kickCd: 0, slide: 0, stun: 0, touchCd: 0 });
    const k = g.keepers[s];
    Object.assign(k, { x: k.home, y: GROUND, vy: 0, reach: 0, stun: 0, cd: 0, thinkT: 0, tx: k.home });
  }
  Object.assign(g.ball, { vx: 0, vy: 0, fire: 0 });
  g.trail.length = 0;
  g.stillT = 0;
}

/** La palla cade dall'alto a metà campo, verso chi ha appena subito gol. */
function setupKickoff(g: Game, toward: Side | null) {
  rest(g);
  g.actors.me.x = W / 2 - 240;
  g.actors.cpu.x = W / 2 + 240;
  g.ball.x = W / 2;
  g.ball.y = 205;
  g.ball.vx = toward ? (toward === "me" ? -70 : 70) : (Math.random() - 0.5) * 60;
  g.phase = "kickoff";
  g.phaseT = 1.3;
  g.nextKickoff = null;
  g.banner = {
    title: g.golden ? "Golden gol" : toward ? "Si riparte" : "Pronti…",
    sub: g.golden ? "Chi segna vince" : toward ? `Palla verso ${g.actors[toward].def.short}` : "La palla cade a metà campo",
    tone: toward ?? "neutral",
    until: g.clock + g.phaseT,
  };
  g.events.push("whistle");
}

function finish(g: Game) {
  g.phase = "end";
  g.banner = null;
  const won: Side = g.score.me > g.score.cpu ? "me" : "cpu";
  setMood(g, won, "happy", 99);
  setMood(g, other(won), "sad", 99);
  g.events.push("end");
}

function setMood(g: Game, side: Side, mood: Mood, t: number) {
  for (const c of [g.actors[side], g.keepers[side]]) {
    c.mood = mood;
    c.moodT = t;
  }
}

function scoreGoal(g: Game, scorer: Side) {
  // deviazione del portiere su un tiro: il gol è di chi ha tirato
  const own = g.ball.lastTouch !== scorer && !(g.shotBy === scorer && g.shotT < 2);
  g.score[scorer] += 1;
  g.actors[other(scorer)].energy = Math.min(1, g.actors[other(scorer)].energy + 0.2);
  g.phase = "goal";
  g.phaseT = 2.5;
  g.nextKickoff = other(scorer);
  g.banner = {
    title: "Gol!",
    sub: own ? `Autogol di ${g.actors[other(scorer)].def.short}` : g.actors[scorer].def.name,
    tone: scorer,
    until: g.clock + g.phaseT,
  };
  setMood(g, scorer, "happy", g.phaseT);
  setMood(g, other(scorer), "sad", g.phaseT);
  g.shake = 1;
  g.events.push("goal");
  burst(g, "goal", scorer === "me" ? W - GOAL_W - 20 : GOAL_W + 20, GROUND - 90, goalColors(g, scorer));
}

/** Palla fuori (sopra la traversa): passa sempre a chi NON l'ha toccata per ultimo. */
function ballOut(g: Game, end: "left" | "right") {
  const taker = other(g.ball.lastTouch);
  const defender: Side = end === "left" ? "me" : "cpu";
  const t = g.actors[taker];
  const o = g.actors[other(taker)];
  rest(g);
  const inward = end === "left" ? 1 : -1;
  const line = end === "left" ? GOAL_W : W - GOAL_W;
  let label: string;
  if (taker === defender) {
    label = "Rimessa dal fondo";
    t.x = line + inward * 170;
    o.x = line + inward * 640;
  } else {
    label = "Calcio d'angolo";
    t.x = line + inward * 420;
    o.x = line + inward * 130;
  }
  g.ball.x = t.x + t.dir * 56;
  g.ball.y = GROUND - BR;
  g.ball.lastTouch = taker;
  g.phase = "out";
  g.phaseT = 1.25;
  g.banner = { title: "Palla fuori", sub: `${label} · palla a ${t.def.short}`, tone: taker, until: g.clock + g.phaseT };
  g.events.push("whistle");
}

/* ---------- Giocatori ---------- */
function updateActor(g: Game, a: Actor, input: Input, dt: number) {
  a.kick = Math.max(0, a.kick - dt);
  a.kickCd = Math.max(0, a.kickCd - dt);
  a.slideCd = Math.max(0, a.slideCd - dt);
  a.touchCd = Math.max(0, a.touchCd - dt);
  a.stun = Math.max(0, a.stun - dt);
  a.armed = Math.max(0, a.armed - dt);
  if (a.armed <= 0) a.energy = Math.min(1, a.energy + dt * 0.022);
  const free = a.stun <= 0 && a.slide <= 0;

  if (input.kick && !a.prevKick && a.kickCd <= 0 && free) {
    a.kick = KICK_TIME;
    a.kickCd = 0.36;
    a.kickHit = false;
    a.mood = "effort";
    a.moodT = 0.35;
  }
  if (input.power && !a.prevSuper && a.energy >= 1 && a.armed <= 0) {
    a.armed = ARMED_TIME;
    a.energy = 0;
    g.events.push("ready");
  }
  if (input.defend && !a.prevDefend && a.slideCd <= 0 && free && a.grounded) {
    a.slide = SLIDE_TIME;
    a.slideCd = a.slideCdMax;
    a.slideDir = Math.abs(input.mx) > 0.2 ? Math.sign(input.mx) : a.dir;
    a.mood = "effort";
    a.moodT = 0.4;
    g.events.push("slide");
    burst(g, "dust", a.x, GROUND - 4, ["#ffffff", "#d9f5c0"]);
  }
  if (input.jump && a.grounded && free) {
    a.vy = -JUMP;
    a.grounded = false;
    g.events.push("jump");
  }
  a.prevKick = input.kick;
  a.prevDefend = input.defend;
  a.prevSuper = input.power;

  if (a.slide > 0) {
    a.slide = Math.max(0, a.slide - dt);
    a.vx = a.slideDir * a.slideSpeed;
    if (a.slide === 0) a.vx *= 0.35;
  } else if (a.stun > 0) {
    a.vx = approach(a.vx, 0, 700 * dt);
  } else {
    a.vx = approach(a.vx, clamp(input.mx, -1, 1) * a.speed, (a.grounded ? 3600 : 2400) * dt);
  }

  a.vy += BODY_G * dt;
  a.x += a.vx * dt;
  a.y += a.vy * dt;
  if (a.y >= GROUND) {
    a.y = GROUND;
    a.vy = 0;
    a.grounded = true;
  }
  // davanti alle porte ci stanno i portieri
  const own = 30;
  const rival = 138;
  a.x = clamp(a.x, GOAL_W + (a.dir === 1 ? own : rival), W - GOAL_W - (a.dir === 1 ? rival : own));
}

function separate(g: Game) {
  const a = g.actors.me;
  const c = g.actors.cpu;
  const dx = c.x - a.x;
  const dy = Math.abs(c.y - a.y);

  // scivolata sull'avversario: lo butta giù, a meno che non salti
  for (const [s, o] of [[a, c], [c, a]] as const) {
    if (s.slide > 0 && o.stun <= 0 && o.slide <= 0 && Math.abs(dx) < 66 && o.y > GROUND - 34) {
      o.stun = 0.6;
      o.vx = s.slideDir * 330;
      o.vy = -260;
      o.grounded = false;
      o.mood = "sad";
      o.moodT = 0.7;
      s.energy = Math.min(1, s.energy + 0.1);
      g.shake = Math.max(g.shake, 0.3);
      g.events.push("tackle");
      burst(g, "hit", (a.x + c.x) / 2, GROUND - 40, ["#ffffff", "#ffd21f"]);
    }
  }
  const min = 60;
  if (dy < 104 && Math.abs(dx) < min && a.slide <= 0 && c.slide <= 0) {
    const push = (min - Math.abs(dx)) / 2;
    const n = dx === 0 ? 1 : Math.sign(dx);
    a.x -= n * push;
    c.x += n * push;
  }
}

/* ---------- Tiro ---------- */
/** Angolo (parabola tesa) per arrivare all'altezza voluta sulla linea di porta. */
function aimAngle(dist: number, rise: number, v: number, grav: number): number {
  const v2 = v * v;
  const disc = v2 * v2 - grav * (grav * dist * dist + 2 * rise * v2);
  if (disc < 0) return 0.72;
  return Math.atan2(v2 - Math.sqrt(disc), grav * dist);
}

function strike(g: Game, a: Actor) {
  const b = g.ball;
  const goalX = a.dir === 1 ? W - GOAL_W : GOAL_W;
  const dist = Math.max(60, Math.abs(goalX - b.x));
  const height = GROUND - b.y;
  const fire = a.armed > 0;
  const v = fire ? 1330 : a.power * (a.grounded ? 1 : 1.06);
  const grav = fire ? BALL_G * 0.35 : BALL_G;
  // da terra si cerca l'angolo alto, al volo il tiro è teso e basso
  const target = fire ? 60 + Math.random() * 115 : a.grounded ? 156 + Math.random() * 28 : 55 + Math.random() * 60;
  let ang = dist > 760 && !fire ? 0.6 : aimAngle(dist, target - height, v, grav);
  ang = clamp(ang + (Math.random() * 2 - 1) * (fire ? 0.02 : a.accuracy), -0.4, 1);
  b.vx = Math.cos(ang) * v * a.dir;
  b.vy = -Math.sin(ang) * v;
  b.fire = fire ? 1.3 : 0;
  b.lastTouch = a.side;
  a.kickHit = true;
  g.shotT = 0;
  g.shotBy = a.side;
  a.touchCd = 0.14;
  if (fire) {
    a.armed = 0;
    g.shake = Math.max(g.shake, 0.7);
    g.events.push("super");
    burst(g, "super", b.x, b.y, ["#ff7a1a", "#ffd21f", "#ff3d5a", "#ffffff"]);
  } else {
    a.energy = Math.min(1, a.energy + 0.07);
    g.events.push("kick");
    burst(g, "hit", b.x, b.y, ["#ffffff", "#ffe680"]);
  }
}

/* ---------- Palla contro cerchi ---------- */
function bounceOff(b: Ball, cx: number, cy: number, r: number, pvx: number, pvy: number, e: number): number {
  const dx = b.x - cx;
  const dy = b.y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= r + BR || d < 0.001) return 0;
  const nx = dx / d;
  const ny = dy / d;
  b.x = cx + nx * (r + BR);
  b.y = Math.min(GROUND - BR, cy + ny * (r + BR));
  const vn = (b.vx - pvx) * nx + (b.vy - pvy) * ny;
  if (vn < 0) {
    b.vx -= (1 + e) * vn * nx;
    b.vy -= (1 + e) * vn * ny;
  }
  return Math.max(1, -vn);
}

/** Ritorna true se il corpo del giocatore sta toccando la palla. */
function actorBall(g: Game, a: Actor): boolean {
  const b = g.ball;
  const front = (b.x - a.x) * a.dir;
  const height = a.y - b.y;

  if (a.kick > 0.05 && !a.kickHit && front > -22 && front < 82 + a.control * 12 && height > -8 && height < 112) {
    strike(g, a);
    return false;
  }
  if (a.slide > 0 && (b.x - a.x) * a.slideDir > -20 && (b.x - a.x) * a.slideDir < 76 && height < 64) {
    b.vx = a.slideDir * (560 + Math.random() * 120);
    b.vy = -(230 + Math.random() * 160);
    b.fire = 0;
    b.lastTouch = a.side;
    a.touchCd = 0.16;
    g.events.push("bounce");
    return false;
  }
  if (a.touchCd > 0) return false;

  // palla infuocata: travolge chi si mette in mezzo
  if (b.fire > 0 && b.lastTouch !== a.side) {
    if (Math.hypot(b.x - a.x, b.y - (a.y - HEAD_H)) < HEAD_R + BR || Math.hypot(b.x - a.x, b.y - (a.y - 34)) < 28 + BR) {
      a.stun = 0.7;
      a.vx = Math.sign(b.vx) * 380;
      a.vy = -330;
      a.grounded = false;
      a.touchCd = 0.5;
      a.mood = "sad";
      a.moodT = 0.8;
      b.vx *= 0.72;
      g.shake = Math.max(g.shake, 0.5);
      g.events.push("tackle");
      burst(g, "super", b.x, b.y, ["#ff7a1a", "#ffd21f", "#ffffff"]);
      return false;
    }
  }

  const e = 0.62 - a.control * 0.16;
  const head = bounceOff(b, a.x + a.dir * 3, a.y - HEAD_H, HEAD_R, a.vx, a.vy, e);
  if (head > 0) {
    b.lastTouch = a.side;
    if (!a.grounded && b.y < a.y - HEAD_H + 26) {
      // colpo di testa: parte verso la porta
      if (a.armed > 0) {
        strike(g, a);
        return false;
      }
      const goalX = a.dir === 1 ? W - GOAL_W : GOAL_W;
      const v = a.power * 0.64;
      const ang = aimAngle(Math.max(60, Math.abs(goalX - b.x)), 95 - (GROUND - b.y), v, BALL_G);
      b.vx = lerp(b.vx, Math.cos(ang) * v * a.dir, 0.72);
      b.vy = lerp(b.vy, -Math.sin(ang) * v, 0.72);
      g.shotT = 0;
      g.shotBy = a.side;
      a.touchCd = 0.16;
      a.energy = Math.min(1, a.energy + 0.06);
      g.events.push("head");
      burst(g, "hit", b.x, b.y, ["#ffffff", "#9fe8ff"]);
    } else {
      // non deve restare ferma in equilibrio sulla testa
      if (b.vy > -210) b.vy = -(210 + Math.random() * 90);
      b.vx += a.dir * 70;
      if (head > 160) g.events.push("bounce");
    }
    return false;
  }
  const body = bounceOff(b, a.x, a.y - 32, 27, a.vx, a.vy, 0.2);
  if (body > 0) {
    b.lastTouch = a.side;
    return true;
  }
  return false;
}

/* ---------- Portieri ---------- */
/** Altezza e tempo a cui la palla arriverà davanti al portiere (rimbalzi compresi). */
function predict(b: Ball, x: number): { t: number; h: number } | null {
  if ((x - b.x) * b.vx <= 0) return null;
  let { x: px, y: py, vy } = b;
  const h = 1 / 60;
  const g = b.fire > 0 ? BALL_G * 0.35 : BALL_G;
  for (let t = 0; t < 1.6; t += h) {
    vy += g * h;
    px += b.vx * h;
    py += vy * h;
    if (py > GROUND - BR) {
      py = GROUND - BR;
      vy *= -0.7;
    }
    if ((x - px) * b.vx <= 0) return { t, h: GROUND - py };
  }
  return null;
}

function updateKeeper(g: Game, k: Keeper, dt: number) {
  const b = g.ball;
  const tired = Math.min(1, g.goldenT / 45);
  const slow = (k.side === "me" ? g.level.myKeeper : g.level.cpuKeeper) * (1 + tired * 2.5);
  k.cd = Math.max(0, k.cd - dt);
  k.stun = Math.max(0, k.stun - dt);
  k.reach = Math.max(0, k.reach - dt);
  k.thinkT -= dt;

  if (k.thinkT <= 0 && k.stun <= 0) {
    k.thinkT = lerp(0.2, 0.085, k.reflex) * slow * (0.8 + Math.random() * 0.4);
    const dist = Math.abs(b.x - k.x);
    k.tx = k.home + k.dir * clamp((420 - dist) * 0.09, 0, 26);
    const hit = predict(b, k.x + k.dir * 22);
    const awake = g.shotT > lerp(0.4, 0.2, k.reflex) * slow;
    if (hit && awake && dist < 640 && k.y >= GROUND) {
      const need = hit.h - 96;
      const jump = k.jump * (1 - tired * 0.35);
      const peak = (jump * jump) / (2 * BODY_G);
      if (need > 0 && hit.h < GOAL_H + 34) {
        // salta in modo da essere all'altezza giusta quando arriva la palla
        const reachable = Math.min(need, peak * 0.97);
        const rise = (jump - Math.sqrt(Math.max(0, jump * jump - 2 * BODY_G * reachable))) / BODY_G;
        if (hit.t <= rise + 0.07) {
          k.vy = -jump * Math.sqrt(clamp((need + 14) / peak, 0.35, 1));
          k.y -= 1;
          k.reach = 0.55;
        }
      } else if (hit.t < 0.3) {
        k.reach = 0.3;
      }
    }
  }

  k.x = approach(k.x, k.stun > 0 ? k.x : k.tx, 190 * dt);
  k.vy += BODY_G * dt;
  k.y += k.vy * dt;
  if (k.y >= GROUND) {
    k.y = GROUND;
    k.vy = 0;
  }
}

function keeperBall(g: Game, k: Keeper) {
  const b = g.ball;
  // appena respinta la lascia andare, ma se gli torna addosso la ferma di nuovo
  if (k.stun > 0 || (k.cd > 0 && b.vx * k.dir > 0)) return;
  const touching =
    Math.hypot(b.x - k.x, b.y - (k.y - KEEPER_HEAD_H)) < 37 + BR ||
    Math.hypot(b.x - k.x, b.y - (k.y - 32)) < 28 + BR ||
    (k.reach > 0 && Math.hypot(b.x - (k.x + k.dir * 18), b.y - (k.y - 124)) < 20 + BR);
  if (!touching) return;
  // già alle sue spalle: non può più salvarla
  if ((b.x - k.x) * k.dir < -26) return;

  if (b.fire > 0 && Math.random() > 0.34 + k.reflex * 0.36) {
    // il super tiro gli piega le mani
    k.cd = 0.5;
    k.stun = 0.8;
    k.mood = "sad";
    k.moodT = 1;
    b.vx *= 0.82;
    g.events.push("tackle");
    return;
  }
  const hard = Math.hypot(b.vx, b.vy) > 620;
  b.fire = 0;
  if (hard) {
    // tiro forte: respinta corta, si può ribattere
    b.vx = k.dir * (300 + Math.random() * 300);
    b.vy = -(240 + Math.random() * 300);
  } else {
    // palla lenta: la prende e la rilancia lunga, sopra le teste
    b.y = Math.min(b.y, k.y - 126);
    b.vx = k.dir * (330 + Math.random() * 190);
    b.vy = -(480 + Math.random() * 200);
  }
  b.x = Math.max(GOAL_W + BR, Math.min(W - GOAL_W - BR, b.x + k.dir * 8));
  b.lastTouch = k.side;
  k.cd = 0.14;
  // il compagno davanti a lui non deve rispedirla in porta
  g.actors[k.side].touchCd = Math.max(g.actors[k.side].touchCd, 0.3);
  k.reach = Math.max(k.reach, 0.3);
  k.mood = "effort";
  k.moodT = 0.4;
  g.events.push(hard ? "save" : "bounce");
  if (hard) burst(g, "hit", b.x, b.y, ["#ffffff", k.kit.primary]);
}

/* ---------- Palla ---------- */
function moveBall(g: Game, dt: number) {
  const b = g.ball;
  b.fire = Math.max(0, b.fire - dt);
  b.vy += (b.fire > 0 ? BALL_G * 0.35 : BALL_G) * dt;
  b.vx *= Math.exp(-0.1 * dt);
  const sp = Math.hypot(b.vx, b.vy);
  if (sp > MAX_BALL) {
    b.vx *= MAX_BALL / sp;
    b.vy *= MAX_BALL / sp;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.spin += (b.vx * dt) / BR;
  if (b.y > GROUND - BR) {
    b.y = GROUND - BR;
    if (b.vy > 260) g.events.push("bounce");
    if (b.vy > 90) b.vx *= 0.86;
    b.vy = b.vy > 90 ? -b.vy * 0.7 : 0;
    b.vx *= Math.exp(-1.1 * dt);
  }
  if (b.y < -260 && b.vy < 0) b.vy *= -0.4;

  for (const px of [GOAL_W, W - GOAL_W]) {
    const hit = bounceOff(b, px, BAR, POST_R, 0, 0, 0.62);
    if (hit > 90) {
      g.events.push("post");
      g.shake = Math.max(g.shake, 0.25);
    }
  }
}

/** Dopo il gol la palla resta nella rete. */
function netBall(b: Ball) {
  if (b.x < GOAL_W + 30) {
    if (b.x < 16 + BR) {
      b.x = 16 + BR;
      b.vx = Math.abs(b.vx) * 0.18;
    }
    if (b.y < BAR + BR) {
      b.y = BAR + BR;
      b.vy = Math.abs(b.vy) * 0.3;
    }
  } else if (b.x > W - GOAL_W - 30) {
    if (b.x > W - 16 - BR) {
      b.x = W - 16 - BR;
      b.vx = -Math.abs(b.vx) * 0.18;
    }
    if (b.y < BAR + BR) {
      b.y = BAR + BR;
      b.vy = Math.abs(b.vy) * 0.3;
    }
  }
}

function checkGoal(g: Game): boolean {
  const b = g.ball;
  const left = b.x < GOAL_W - 6;
  const right = b.x > W - GOAL_W + 6;
  if (!left && !right) return false;
  if (b.y > BAR + 2) scoreGoal(g, left ? "cpu" : "me");
  else ballOut(g, left ? "left" : "right");
  return true;
}

/** Se la palla resta incastrata o ferma troppo a lungo, l'arbitro la alza. */
function unstick(g: Game, dt: number, squeezed: boolean) {
  const b = g.ball;
  if (squeezed) {
    b.vy = -620;
    b.vx = (Math.random() - 0.5) * 160;
    g.events.push("bounce");
  }
  g.stillT = Math.hypot(b.vx, b.vy) < 45 ? g.stillT + dt : 0;
  if (g.stillT > 3) {
    g.stillT = 0;
    b.vy = -640;
    b.vx = Math.sign(W / 2 - b.x) * 190;
    g.events.push("bounce");
  }
}

/* ---------- Intelligenza della CPU ---------- */
export function botInput(g: Game, side: Side, br: Brain, bot: Bot, dt: number): Input {
  const s = side === "me" ? 1 : -1;
  const mirror = (x: number) => (s === 1 ? x : W - x);
  const a = g.actors[side];
  const o = g.actors[other(side)];
  const b = g.ball;
  const ax = mirror(a.x);
  const ox = mirror(o.x);
  const bx = mirror(b.x);
  const bvx = b.vx * s;
  const bh = GROUND - b.y;
  const ah = GROUND - a.y;
  const ahead = bx - ax;

  br.kick = false;
  br.defend = false;
  br.power = false;
  br.t -= dt;
  if (br.t <= 0) {
    br.t = bot.think * (0.7 + Math.random() * 0.6);
    const noise = (Math.random() * 2 - 1) * bot.noise;
    // dove scenderà la palla all'altezza della testa
    const disc = b.vy * b.vy + 2 * BALL_G * Math.max(0, bh - 110);
    const fall = bh > 130 ? (b.vy * -1 + Math.sqrt(disc)) / BALL_G : 0;
    const landing = clamp(bx + bvx * clamp(fall, 0, 1.4), GOAL_W, W - GOAL_W);
    br.jump = false;

    if (ahead < -10) {
      // palla alle spalle: la si scavalca per non spingerla nella propria porta
      br.tx = bx - 90;
      if (ahead > -130 && bh < 90) br.jump = true;
    } else {
      br.tx = (bh > 130 ? landing - 26 : bx - 46) + noise;
      const threat = ox - bx < 110 && ox > bx - 20 && bh < 120;
      if (threat && ahead > 230) br.tx = Math.min(br.tx, bx - 170);
      if (threat && a.slideCd <= 0 && ahead > 40 && ahead < 200 && Math.random() < bot.slide) br.defend = true;
    }
    br.tx = clamp(br.tx, GOAL_W + 34, W - GOAL_W - 140);

    const inReach = ahead > -16 && ahead < 86 && bh > ah - 4 && bh < ah + 106;
    if (inReach && Math.random() < bot.kick) br.kick = true;
    if (a.grounded && Math.random() < bot.jump) {
      if (Math.abs(landing - ax) < 74 && bh > 135 && bh < 290 && b.vy > -160) br.jump = true;
      // muro: salta davanti ai tiri che gli passerebbero sopra
      const hit = bvx < -380 && ahead > 40 && ahead < 330 ? predict(b, a.x) : null;
      if (hit && hit.h > 112 && hit.h < 250 && hit.t < 0.34) br.jump = true;
    }
    if (a.energy >= 1 && ahead > -10 && ahead < 190 && ax > W * 0.28 && Math.random() < bot.power) br.power = true;
  }
  return {
    mx: clamp((br.tx - ax) / 26, -1, 1) * bot.speed * s,
    jump: br.jump,
    kick: br.kick,
    defend: br.defend,
    power: br.power,
  };
}

/* ---------- Passo di simulazione ---------- */
function decayMoods(g: Game, dt: number) {
  for (const s of SIDES)
    for (const c of [g.actors[s], g.keepers[s]])
      if (c.moodT > 0) {
        c.moodT -= dt;
        if (c.moodT <= 0) c.mood = "normal";
      }
}

/** `rival` è il comando del secondo giocatore umano (online); se manca gioca la CPU. */
export function step(g: Game, dt: number, input: Input, rival?: Input) {
  g.clock += dt;
  updateEffects(g, dt);
  if (g.banner && g.clock > g.banner.until) g.banner = null;
  if (g.phase === "end") return;
  decayMoods(g, dt);

  if (g.phase !== "play") {
    for (const [a, i] of [[g.actors.me, input], [g.actors.cpu, rival ?? NO_INPUT]] as const) {
      // i tasti già premuti a gioco fermo non contano come nuovi
      a.prevKick = i.kick;
      a.prevDefend = i.defend;
      a.prevSuper = i.power;
    }
    g.phaseT -= dt;
    if (g.phase === "goal") {
      // rallentatore, palla in rete ed esultanza
      const slow = dt * (g.phaseT > 1.7 ? 0.35 : 1);
      moveBall(g, slow);
      netBall(g.ball);
      const scorer = g.nextKickoff ? other(g.nextKickoff) : "me";
      for (const s of SIDES) {
        const a = g.actors[s];
        updateActor(g, a, { ...NO_INPUT, jump: s === scorer && g.phaseT < 2 }, slow);
        const k = g.keepers[s];
        k.vy += BODY_G * slow;
        k.y = Math.min(GROUND, k.y + k.vy * slow);
      }
    }
    if (g.phaseT <= 0) {
      if (g.phase === "goal") {
        if (g.golden || g.time <= 0) finish(g);
        else setupKickoff(g, g.nextKickoff);
        return;
      }
      g.phase = "play";
      g.banner = null;
    }
    return;
  }

  if (g.golden) g.goldenT += dt;
  else {
    g.time -= dt;
    if (g.time <= 0) {
      g.time = 0;
      if (g.score.me !== g.score.cpu) {
        finish(g);
        return;
      }
      g.golden = true;
      setupKickoff(g, null);
      return;
    }
  }

  const foe = rival ?? botInput(g, "cpu", g.brain, g.level.bot, dt);
  g.shotT += dt;
  const n = Math.max(1, Math.ceil(dt * 120));
  const h = dt / n;
  for (let i = 0; i < n; i++) {
    updateActor(g, g.actors.me, input, h);
    updateActor(g, g.actors.cpu, foe, h);
    separate(g);
    updateKeeper(g, g.keepers.me, h);
    updateKeeper(g, g.keepers.cpu, h);
    moveBall(g, h);
    keeperBall(g, g.keepers.me);
    keeperBall(g, g.keepers.cpu);
    const t1 = actorBall(g, g.actors.me);
    const t2 = actorBall(g, g.actors.cpu);
    unstick(g, h, t1 && t2);
    if (checkGoal(g)) return;
  }
}

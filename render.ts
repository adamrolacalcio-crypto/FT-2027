import { BAR, BR, GOAL_W, GROUND, HEAD_H, KEEPER_HEAD_H, W } from "./engine";
import type { Actor, Game, Keeper } from "./engine";
import { faceUri, mix } from "./face";
import type { Mood } from "./face";
import type { CharDef, Kit } from "./players";

const FONT = '"Barlow Condensed", "Arial Narrow", Arial, sans-serif';
const SUN = "#ffd21f";
const CYAN = "#3ad7ff";
const CORAL = "#ff4f7b";

/** Come il campo viene inquadrato sullo schermo (misure in pixel CSS). */
export interface View {
  cw: number;
  ch: number;
  dpr: number;
  scale: number;
  /** x del campo sul bordo sinistro dello schermo */
  camX: number;
  /** altezza dello schermo a cui sta il prato */
  groundY: number;
}

/**
 * Sceglie lo zoom: tutto il campo se ci sta, altrimenti (telefono in verticale)
 * una parte più grande che segue l'azione.
 */
export function computeView(cw: number, ch: number, dpr: number, touch: boolean): View {
  const portrait = ch > cw * 1.05;
  const below = touch ? (portrait ? 270 : 92) : Math.max(76, ch * 0.13);
  const byHeight = (ch - below) / 520;
  const byWidth = Math.max(cw / W, portrait ? cw / 700 : 0);
  const scale = Math.max(0.2, Math.min(byHeight, byWidth));
  return { cw, ch, dpr, scale, camX: W / 2 - cw / scale / 2, groundY: ch - below };
}

export function followCamera(v: View, g: Game, dt: number) {
  const span = v.cw / v.scale;
  if (span >= W) {
    v.camX = W / 2 - span / 2;
    return;
  }
  const focus = g.ball.x * 0.6 + g.actors.me.x * 0.4;
  const target = Math.max(-16, Math.min(W + 16 - span, focus - span / 2));
  v.camX += (target - v.camX) * Math.min(1, dt * 5);
}

/* ---------- Teste ---------- */
const SPRITE_W = 320;
const SPRITE_H = 384;
interface Sprite {
  canvas: HTMLCanvasElement;
  ready: boolean;
}
const sprites = new Map<string, Sprite>();
const MOODS: Mood[] = ["normal", "happy", "sad", "effort"];

/** Disegna la faccia SVG una volta sola in un canvas: durante la partita si copia quello. */
function headSprite(def: CharDef, mood: Mood): Sprite {
  const key = `${def.id}|${mood}`;
  const cached = sprites.get(key);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  canvas.width = SPRITE_W;
  canvas.height = SPRITE_H;
  const sp: Sprite = { canvas, ready: false };
  sprites.set(key, sp);
  const img = new Image();
  img.onload = () => {
    canvas.getContext("2d")?.drawImage(img, 0, 0, SPRITE_W, SPRITE_H);
    sp.ready = true;
  };
  img.src = faceUri(def.id, def.face, { look: 10, mood });
  return sp;
}

export function preloadHeads(defs: CharDef[]) {
  for (const d of defs) for (const m of MOODS) headSprite(d, m);
}

const HEAD = 0.6;
const FACE_Y = 116;

function drawHead(ctx: CanvasRenderingContext2D, def: CharDef, mood: Mood, scale: number, fallback: string) {
  let sp = headSprite(def, mood);
  if (!sp.ready) sp = headSprite(def, "normal");
  if (!sp.ready) {
    ctx.fillStyle = fallback;
    ctx.beginPath();
    ctx.arc(0, 0, 66 * scale, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.drawImage(sp.canvas, -100 * scale, -FACE_Y * scale, 200 * scale, 240 * scale);
}

/* ---------- Stadio ---------- */
const TILE_W = 760;
const TILE_H = 300;
let crowdTile: HTMLCanvasElement | null = null;

/** Tribune con il pubblico: disegnate una volta, poi ripetute. */
function crowd(): HTMLCanvasElement {
  if (crowdTile) return crowdTile;
  const c = document.createElement("canvas");
  c.width = TILE_W;
  c.height = TILE_H;
  const x = c.getContext("2d");
  crowdTile = c;
  if (!x) return c;
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const shirts = ["#ffd21f", "#3ad7ff", "#ff4f7b", "#ffffff", "#8c6bff", "#ff9d3c", "#5df0a5", "#f4f0ff"];
  const skins = ["#f3c6a3", "#d09466", "#945b38", "#fbd9c2", "#6d432b"];
  const base = x.createLinearGradient(0, 0, 0, TILE_H);
  base.addColorStop(0, "#241a63");
  base.addColorStop(1, "#38267f");
  x.fillStyle = base;
  x.fillRect(0, 0, TILE_W, TILE_H);
  for (let row = 0; row < 15; row++) {
    const y = 14 + row * 19 + (row > 6 ? 12 : 0);
    x.fillStyle = "rgba(10,8,50,0.35)";
    x.fillRect(0, y + 9, TILE_W, 3);
    for (let i = 0; i < 54; i++) {
      const px = i * 14.1 + (row % 2) * 7 + rnd() * 3;
      if (rnd() < 0.07) continue;
      const up = rnd() < 0.16 ? 4 : 0;
      x.fillStyle = shirts[Math.floor(rnd() * shirts.length)];
      x.globalAlpha = 0.62 + rnd() * 0.3;
      x.beginPath();
      x.roundRect(px - 4.6, y - up, 9.2, 10, 3);
      x.fill();
      if (up) x.fillRect(px - 6, y - 12, 2.4, 9), x.fillRect(px + 3.8, y - 12, 2.4, 9);
      x.fillStyle = skins[Math.floor(rnd() * skins.length)];
      x.beginPath();
      x.arc(px, y - 4 - up, 3.9, 0, Math.PI * 2);
      x.fill();
    }
  }
  x.globalAlpha = 1;
  // parapetto tra i due anelli
  x.fillStyle = "#4a35a8";
  x.fillRect(0, 142, TILE_W, 13);
  x.fillStyle = "#6f55dd";
  x.fillRect(0, 142, TILE_W, 3);
  return c;
}

function drawStadium(ctx: CanvasRenderingContext2D, wave: number, left: number, right: number, topY: number) {
  // cielo al tramonto
  const horizon = GROUND - 60;
  const sky = ctx.createLinearGradient(0, topY, 0, horizon);
  sky.addColorStop(0, "#152a96");
  sky.addColorStop(0.38, "#4a3fce");
  sky.addColorStop(0.68, "#c94fc4");
  sky.addColorStop(0.88, "#ff7f7a");
  sky.addColorStop(1, "#ffc36b");
  ctx.fillStyle = sky;
  ctx.fillRect(left, topY, right - left, horizon - topY + 10);

  // tribune
  const standTop = GROUND - 78 - TILE_H;
  const tile = crowd();
  const first = Math.floor(left / TILE_W) * TILE_W;
  for (let x = first; x < right; x += TILE_W) ctx.drawImage(tile, x, standTop - wave, TILE_W + 1, TILE_H + 8);
  // velo: il pubblico resta sullo sfondo e i giocatori risaltano
  const veil = ctx.createLinearGradient(0, standTop, 0, standTop + TILE_H);
  veil.addColorStop(0, "rgba(38,24,120,0.62)");
  veil.addColorStop(1, "rgba(46,30,140,0.36)");
  ctx.fillStyle = veil;
  ctx.fillRect(left, standTop - wave, right - left, TILE_H + 8);
  // tettoia
  ctx.fillStyle = "#1a1452";
  ctx.beginPath();
  ctx.moveTo(left, standTop - 34);
  ctx.quadraticCurveTo((left + right) / 2, standTop - 62, right, standTop - 34);
  ctx.lineTo(right, standTop + 5);
  ctx.quadraticCurveTo((left + right) / 2, standTop - 20, left, standTop + 5);
  ctx.closePath();
  ctx.fill();
  const shade = ctx.createLinearGradient(0, standTop, 0, standTop + 90);
  shade.addColorStop(0, "rgba(14,8,56,0.7)");
  shade.addColorStop(1, "rgba(14,8,56,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(left, standTop - 12, right - left, 102);

  // riflettori
  for (const fx of [W * 0.16, W * 0.5, W * 0.84]) {
    const y = standTop - 38;
    const glow = ctx.createRadialGradient(fx, y, 4, fx, y, 150);
    glow.addColorStop(0, "rgba(255,250,220,0.85)");
    glow.addColorStop(0.25, "rgba(255,240,190,0.28)");
    glow.addColorStop(1, "rgba(255,240,190,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(fx - 150, y - 150, 300, 300);
    ctx.fillStyle = "#fffdf0";
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(fx + i * 15, y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // cartelloni
  const boardY = GROUND - 80;
  const colors = [SUN, "#2f6bff", CORAL, "#12c9a4"];
  const inks = ["#16225c", "#ffffff", "#ffffff", "#07352c"];
  const bw = 200;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = Math.floor(left / bw); i * bw < right; i++) {
    const k = ((i % 4) + 4) % 4;
    ctx.fillStyle = colors[k];
    ctx.fillRect(i * bw, boardY, bw + 0.5, 40);
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    ctx.fillRect(i * bw, boardY, bw + 0.5, 5);
    ctx.fillStyle = inks[k];
    ctx.font = `italic 800 27px ${FONT}`;
    ctx.fillText(k % 2 ? "UNO CONTRO UNO" : "FT 27", i * bw + bw / 2, boardY + 23);
  }
}

function drawPitch(ctx: CanvasRenderingContext2D, left: number, right: number, bottom: number) {
  const back = GROUND - 40;
  const grass = ctx.createLinearGradient(0, back, 0, bottom);
  grass.addColorStop(0, "#3fd268");
  grass.addColorStop(0.35, "#2bbd57");
  grass.addColorStop(1, "#128a43");
  ctx.fillStyle = grass;
  ctx.fillRect(left, back, right - left, bottom - back);

  // fasce di taglio in prospettiva
  const depth = bottom - back;
  const fan = (x: number) => x + (x - W / 2) * (depth / 520);
  ctx.fillStyle = "rgba(255,255,255,0.09)";
  const sw = 107;
  for (let i = Math.floor(left / sw) - 2; i * sw < right + 2 * sw; i += 2) {
    ctx.beginPath();
    ctx.moveTo(i * sw, back);
    ctx.lineTo((i + 1) * sw, back);
    ctx.lineTo(fan((i + 1) * sw), bottom);
    ctx.lineTo(fan(i * sw), bottom);
    ctx.closePath();
    ctx.fill();
  }

  // linee
  const front = GROUND + 62;
  const at = (x: number, y: number) => x + (x - W / 2) * ((y - back) / 520);
  ctx.strokeStyle = "rgba(255,255,255,0.88)";
  ctx.lineWidth = 4;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(at(GOAL_W, back + 8), back + 8);
  ctx.lineTo(at(W - GOAL_W, back + 8), back + 8);
  ctx.lineTo(at(W - GOAL_W, front), front);
  ctx.lineTo(at(GOAL_W, front), front);
  ctx.closePath();
  ctx.moveTo(W / 2, back + 8);
  ctx.lineTo(W / 2, front);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(W / 2, GROUND + 10, 118, 28, 0, 0, Math.PI * 2);
  ctx.stroke();
  for (const s of [-1, 1]) {
    const x = s < 0 ? GOAL_W + 170 : W - GOAL_W - 170;
    ctx.beginPath();
    ctx.moveTo(at(s < 0 ? GOAL_W : W - GOAL_W, back + 20), back + 20);
    ctx.lineTo(at(x, back + 20), back + 20);
    ctx.lineTo(at(x, front - 14), front - 14);
    ctx.lineTo(at(s < 0 ? GOAL_W : W - GOAL_W, front - 14), front - 14);
    ctx.stroke();
  }
}

/* ---------- Porte ---------- */
const DEPTH = 34;

function goalPoints(left: boolean) {
  const m = (x: number) => (left ? x : W - x);
  return {
    nearFoot: [m(GOAL_W - 4), GROUND + 16],
    nearTop: [m(GOAL_W - 4), BAR + 4],
    farFoot: [m(GOAL_W + 4), GROUND - DEPTH + 8],
    farTop: [m(GOAL_W + 4), BAR - 12],
    backNear: [m(8), GROUND + 12],
    backFar: [m(20), GROUND - DEPTH + 8],
    backTopNear: [m(30), BAR + 6],
    backTopFar: [m(40), BAR - 10],
  } as Record<string, [number, number]>;
}

function mesh(ctx: CanvasRenderingContext2D, a: number[], b: number[], c: number[], d: number[], nx: number, ny: number) {
  const p = (u: number, w: number) => [
    (a[0] * (1 - u) + b[0] * u) * (1 - w) + (d[0] * (1 - u) + c[0] * u) * w,
    (a[1] * (1 - u) + b[1] * u) * (1 - w) + (d[1] * (1 - u) + c[1] * u) * w,
  ];
  ctx.beginPath();
  for (let i = 0; i <= nx; i++) {
    const [x1, y1] = p(i / nx, 0);
    const [x2, y2] = p(i / nx, 1);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  for (let j = 0; j <= ny; j++) {
    const [x1, y1] = p(0, j / ny);
    const [x2, y2] = p(1, j / ny);
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.stroke();
}

function post(ctx: CanvasRenderingContext2D, a: number[], b: number[], w: number) {
  ctx.lineCap = "round";
  ctx.strokeStyle = "#1a1f4d";
  ctx.lineWidth = w + 4;
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]);
  ctx.lineTo(b[0], b[1]);
  ctx.stroke();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = w;
  ctx.stroke();
  ctx.strokeStyle = "rgba(120,140,220,0.5)";
  ctx.lineWidth = w * 0.3;
  ctx.beginPath();
  ctx.moveTo(a[0] + w * 0.25, a[1]);
  ctx.lineTo(b[0] + w * 0.25, b[1]);
  ctx.stroke();
  ctx.lineCap = "butt";
}

function drawGoalBack(ctx: CanvasRenderingContext2D, left: boolean) {
  const q = goalPoints(left);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  for (const p of [q.nearFoot, q.nearTop, q.backTopNear, q.backNear]) ctx.lineTo(p[0], p[1]);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.5)";
  ctx.lineWidth = 1.6;
  mesh(ctx, q.farTop, q.backTopFar, q.backFar, q.farFoot, 5, 11);
  mesh(ctx, q.backTopFar, q.backTopNear, q.backNear, q.backFar, 3, 11);
  post(ctx, q.farFoot, q.farTop, 7);
}

function drawGoalFront(ctx: CanvasRenderingContext2D, left: boolean) {
  const q = goalPoints(left);
  ctx.strokeStyle = "rgba(255,255,255,0.42)";
  ctx.lineWidth = 1.6;
  mesh(ctx, q.nearTop, q.backTopNear, q.backNear, q.nearFoot, 5, 11);
  mesh(ctx, q.nearTop, q.farTop, q.backTopFar, q.backTopNear, 2, 4);
  post(ctx, q.farTop, q.nearTop, 9);
  post(ctx, q.nearTop, q.backTopNear, 4);
  post(ctx, q.nearFoot, q.nearTop, 10);
}

/* ---------- Personaggi ---------- */
function shadow(ctx: CanvasRenderingContext2D, x: number, height: number, rx: number) {
  const k = Math.max(0.35, 1 - height / 420);
  ctx.fillStyle = `rgba(5,40,30,${0.42 * k})`;
  ctx.beginPath();
  ctx.ellipse(x, GROUND + 3, rx * k, rx * 0.22 * k, 0, 0, Math.PI * 2);
  ctx.fill();
}

function limb(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number, color: string, edge: string) {
  ctx.lineCap = "round";
  ctx.strokeStyle = edge;
  ctx.lineWidth = w + 4;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke();
}

function boot(ctx: CanvasRenderingContext2D, x: number, y: number, ang: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.beginPath();
  ctx.moveTo(-9, -8);
  ctx.lineTo(4, -8);
  ctx.quadraticCurveTo(17, -6, 17, 1);
  ctx.quadraticCurveTo(17, 5, 12, 5);
  ctx.lineTo(-8, 5);
  ctx.quadraticCurveTo(-12, 2, -9, -8);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = "#1a1030";
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillRect(-6, -5, 11, 2.6);
  ctx.restore();
}

interface Pose {
  stride: number;
  moving: boolean;
  air: boolean;
  /** 0 = fermo, 1 = gamba tutta avanti */
  kick: number;
  slide: boolean;
  armsUp: boolean;
  gloves: boolean;
}

const SKIN_OF: Record<string, string> = {
  s1: "#fbd9c2", s2: "#f3c6a3", s3: "#e5ae84", s4: "#d09466", s5: "#b3754a", s6: "#945b38", s7: "#75462c", s8: "#593624",
};
const skinOf = (def: CharDef) => SKIN_OF[def.face.split(" ")[0]] ?? "#e5ae84";

/** Corpicino sotto il testone. Coordinate: piedi in (0,0), verso destra. */
function drawBody(ctx: CanvasRenderingContext2D, def: CharDef, kit: Kit, pose: Pose, bootColor: string) {
  const skin = skinOf(def);
  const edge = "#1a1030";
  const shorts = mix(kit.trim, "#0d1230", 0.12);
  const swing = pose.moving ? Math.sin(pose.stride) : 0;

  const leg = (side: number) => {
    const hipX = side * 7;
    let fx = hipX + swing * side * 15;
    let fy = pose.moving ? -Math.max(0, Math.cos(pose.stride) * side) * 9 : 0;
    let ang = pose.moving ? -swing * side * 0.25 : 0;
    if (pose.air) {
      fx = hipX + (side > 0 ? 9 : -9);
      fy = side > 0 ? -7 : -2;
      ang = side > 0 ? -0.25 : 0.35;
    }
    if (pose.slide) {
      fx = side > 0 ? 40 : 14;
      fy = side > 0 ? -5 : -3;
      ang = -0.25;
    } else if (side > 0 && pose.kick > 0) {
      // calcio: la gamba parte da dietro e arriva davanti in alto
      const a = -0.9 + pose.kick * 2.35;
      fx = 5 + Math.sin(a) * 36;
      fy = -34 + Math.cos(a) * 34;
      ang = -a * 0.75;
    }
    const kneeX = (hipX + fx) / 2 + (pose.slide ? 0 : 3);
    const kneeY = (-32 + fy) / 2 - 1;
    limb(ctx, hipX, -32, kneeX, kneeY, 11, skin, edge);
    limb(ctx, kneeX, kneeY, fx, fy - 7, 10.5, kit.primary === "#ffffff" ? kit.trim : kit.primary, edge);
    boot(ctx, fx, fy - 5, ang, bootColor);
  };
  const arm = (side: number) => {
    let hx = side * 24 - swing * side * 9;
    let hy = -36 - (pose.moving ? Math.abs(swing) * 4 : 0);
    if (pose.air) {
      hx = side * 32;
      hy = -58;
    }
    if (pose.armsUp) {
      // braccia dietro alla testa, mani che spuntano sopra
      hx = 10 + side * 24;
      hy = -140 - side * 4;
    }
    limb(ctx, side * 15, -54, hx, hy, 9, pose.gloves ? kit.primary : skin, edge);
    ctx.beginPath();
    ctx.arc(hx, hy, pose.gloves ? 11 : 6, 0, Math.PI * 2);
    ctx.fillStyle = pose.gloves ? "#ffffff" : skin;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = edge;
    ctx.stroke();
    if (pose.gloves) {
      ctx.fillStyle = CORAL;
      ctx.fillRect(hx - 6, hy + 4, 12, 3.5);
    }
  };

  arm(-1);
  if (pose.armsUp) arm(1);
  leg(-1);
  leg(1);
  // pantaloncini
  ctx.beginPath();
  ctx.roundRect(-17, -43, 34, 17, 6);
  ctx.fillStyle = shorts;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = edge;
  ctx.stroke();
  // maglia
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-20, -68, 40, 32, 10);
  ctx.clip();
  ctx.fillStyle = kit.primary;
  ctx.fillRect(-20, -68, 40, 32);
  if (kit.stripes) {
    ctx.fillStyle = kit.stripes;
    for (const x of [-14, -1, 12]) ctx.fillRect(x, -68, 7, 32);
  }
  ctx.fillStyle = "rgba(10,10,40,0.2)";
  ctx.fillRect(-20, -52, 14, 20);
  ctx.fillStyle = kit.trim;
  ctx.fillRect(-20, -40, 40, 4);
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(-20, -68, 40, 32, 10);
  ctx.stroke();
  if (!pose.armsUp) arm(1);
}

/** Fiamme intorno alla testa quando il super tiro è pronto. */
function aura(ctx: CanvasRenderingContext2D, t: number, r: number, still: boolean) {
  const glow = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 2);
  glow.addColorStop(0, "rgba(255,190,40,0.75)");
  glow.addColorStop(0.5, "rgba(255,95,40,0.38)");
  glow.addColorStop(1, "rgba(255,60,60,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI + (i / 10) * Math.PI;
    const flick = still ? 1 : 0.75 + Math.sin(t * 13 + i * 2.1) * 0.3;
    const x = Math.cos(a) * r * 1.02;
    const y = Math.sin(a) * r * 1.05;
    const h = r * 0.75 * flick;
    ctx.fillStyle = i % 2 ? "#ffd21f" : "#ff7a1a";
    ctx.beginPath();
    ctx.moveTo(x - 9, y + 8);
    ctx.quadraticCurveTo(x - 7, y - h * 0.5, x + Math.cos(a) * 5, y - h);
    ctx.quadraticCurveTo(x + 8, y - h * 0.4, x + 9, y + 8);
    ctx.fill();
  }
}

function stars(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.fillStyle = SUN;
  ctx.strokeStyle = "#1a1030";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) {
    const a = t * 7 + (i * Math.PI * 2) / 3;
    const cx = x + Math.cos(a) * 34;
    const cy = y + Math.sin(a) * 9;
    ctx.beginPath();
    for (let j = 0; j < 10; j++) {
      const r = j % 2 ? 3.4 : 8;
      const b = -Math.PI / 2 + (j * Math.PI) / 5;
      ctx.lineTo(cx + Math.cos(b) * r, cy + Math.sin(b) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawActor(ctx: CanvasRenderingContext2D, a: Actor, g: Game) {
  const moving = Math.abs(a.vx) > 30 && a.y >= GROUND - 1;
  const sliding = a.slide > 0;
  ctx.save();
  ctx.translate(a.x, a.y);
  // corre sempre guardando la porta da attaccare; in scivolata si gira
  const face = sliding ? a.slideDir : a.dir;
  ctx.scale(face, 1);
  if (sliding) {
    ctx.translate(-6, 6);
    ctx.rotate(-0.62);
  } else if (a.stun > 0) ctx.rotate(-0.3);
  else ctx.rotate(((a.vx * a.dir) / 460) * 0.09);
  const stretch = a.y < GROUND - 1 ? 1 + Math.min(0.07, Math.abs(a.vy) / 9000) : 1;
  ctx.scale(1 / stretch, stretch);

  if (a.armed > 0) {
    ctx.save();
    ctx.translate(3, -HEAD_H - 6);
    aura(ctx, g.clock, 60, g.reducedMotion);
    ctx.restore();
  }
  drawBody(
    ctx,
    a.def,
    a.kit,
    {
      stride: a.x * 0.055 * a.dir,
      moving,
      air: a.y < GROUND - 1,
      kick: a.kick > 0 ? Math.min(1, (0.26 - a.kick) / 0.12) : 0,
      slide: sliding,
      armsUp: a.mood === "happy" && g.phase !== "play",
      gloves: false,
    },
    a.side === "me" ? SUN : "#ffffff",
  );
  const bob = moving && !g.reducedMotion ? Math.abs(Math.sin(a.x * 0.055)) * 2.5 : 0;
  ctx.translate(3, -HEAD_H - bob);
  drawHead(ctx, a.def, a.mood, HEAD, a.kit.primary);
  ctx.restore();
  if (a.stun > 0) stars(ctx, a.x, a.y - 148, g.clock);
}

function drawKeeper(ctx: CanvasRenderingContext2D, k: Keeper, g: Game) {
  ctx.save();
  ctx.translate(k.x, k.y);
  ctx.scale(k.dir, 1);
  if (k.stun > 0) ctx.rotate(-0.4);
  const up = k.reach > 0 || (k.mood === "happy" && g.phase !== "play");
  drawBody(
    ctx,
    k.def,
    k.kit,
    { stride: k.x * 0.09, moving: false, air: k.y < GROUND - 1, kick: 0, slide: false, armsUp: up, gloves: true },
    "#1d2350",
  );
  ctx.translate(2, -KEEPER_HEAD_H - 2);
  drawHead(ctx, k.def, k.mood, HEAD * 0.9, k.kit.primary);
  ctx.restore();
  if (k.stun > 0) stars(ctx, k.x, k.y - 134, g.clock);
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.26;
  ctx.strokeStyle = "rgba(12,18,70,0.9)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawBall(ctx: CanvasRenderingContext2D, g: Game) {
  const b = g.ball;
  // scia
  const fast = Math.hypot(b.vx, b.vy) > 560;
  if (!g.reducedMotion && (fast || b.fire > 0)) {
    g.trail.forEach((p, i) => {
      const k = (i + 1) / g.trail.length;
      ctx.globalAlpha = k * (b.fire > 0 ? 0.75 : 0.28);
      ctx.fillStyle = b.fire > 0 ? (i % 2 ? "#ff7a1a" : SUN) : "#ffffff";
      ctx.beginPath();
      ctx.arc(p.x, p.y, BR * (0.3 + k * (b.fire > 0 ? 0.95 : 0.6)), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
  if (b.fire > 0) {
    const glow = ctx.createRadialGradient(b.x, b.y, 6, b.x, b.y, 58);
    glow.addColorStop(0, "rgba(255,220,90,0.95)");
    glow.addColorStop(0.5, "rgba(255,110,40,0.5)");
    glow.addColorStop(1, "rgba(255,60,60,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(b.x - 58, b.y - 58, 116, 116);
  }
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.save();
  ctx.rotate(b.spin);
  ctx.beginPath();
  ctx.arc(0, 0, BR, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-BR, -BR, BR * 2, BR * 2);
  const pent = (cx: number, cy: number, r: number, rot: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) ctx.lineTo(cx + Math.cos(rot + (i * Math.PI * 2) / 5) * r, cy + Math.sin(rot + (i * Math.PI * 2) / 5) * r);
    ctx.closePath();
    ctx.fill();
  };
  ctx.strokeStyle = "#8892c4";
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7);
    ctx.lineTo(Math.cos(a) * 14, Math.sin(a) * 14);
    ctx.stroke();
    pent(Math.cos(a) * 18.5, Math.sin(a) * 18.5, 7.4, a, i % 2 ? "#2f4be0" : CORAL);
  }
  pent(0, 0, 7.6, -Math.PI / 2, "#1b2456");
  ctx.restore();
  // luce e ombra restano ferme mentre la palla gira
  const vol = ctx.createRadialGradient(-7, -8, 2, 0, 0, BR + 2);
  vol.addColorStop(0, "rgba(255,255,255,0.75)");
  vol.addColorStop(0.45, "rgba(255,255,255,0)");
  vol.addColorStop(1, "rgba(15,20,80,0.42)");
  ctx.fillStyle = vol;
  ctx.beginPath();
  ctx.arc(0, 0, BR, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = "#141a4a";
  ctx.stroke();
  ctx.restore();
}

/** Stadio e prato non cambiano: si disegnano una volta per ogni misura dello schermo. */
const EDGE = 24;
let backdrop: { key: string; canvas: HTMLCanvasElement; left: number; top: number } | null = null;

function getBackdrop(v: View) {
  const key = `${v.cw}x${v.ch}@${v.dpr}/${v.scale}`;
  if (backdrop?.key === key) return backdrop;
  const span = v.cw / v.scale;
  const left = (span >= W ? W / 2 - span / 2 : -16) - EDGE;
  const right = (span >= W ? W / 2 + span / 2 : W + 16) + EDGE;
  const top = GROUND - v.groundY / v.scale - EDGE;
  const bottom = GROUND + (v.ch - v.groundY) / v.scale + EDGE;
  const canvas = document.createElement("canvas");
  const px = v.scale * v.dpr;
  canvas.width = Math.ceil((right - left) * px);
  canvas.height = Math.ceil((bottom - top) * px);
  const c = canvas.getContext("2d");
  if (c) {
    c.setTransform(px, 0, 0, px, -left * px, -top * px);
    drawStadium(c, 0, left, right, top);
    drawPitch(c, left, right, bottom);
  }
  backdrop = { key, canvas, left, top };
  return backdrop;
}

export function render(ctx: CanvasRenderingContext2D, g: Game, v: View) {
  const s = v.scale;
  const shake = g.reducedMotion ? 0 : g.shake * g.shake * 9;
  const sx = shake ? Math.sin(g.clock * 71) * shake : 0;
  const sy = shake ? Math.cos(g.clock * 57) * shake : 0;
  ctx.setTransform(s * v.dpr, 0, 0, s * v.dpr, (-v.camX * s + sx) * v.dpr, (v.groundY - GROUND * s + sy) * v.dpr);
  ctx.imageSmoothingQuality = "high";
  const left = v.camX - 20;
  const right = v.camX + v.cw / s + 20;
  const topY = GROUND - v.groundY / s - 20;
  const bottom = GROUND + (v.ch - v.groundY) / s + 20;

  if (g.phase === "goal" && !g.reducedMotion) {
    // dopo un gol il pubblico salta
    drawStadium(ctx, Math.abs(Math.sin(g.clock * 9)) * 7, left, right, topY);
    drawPitch(ctx, left, right, bottom);
  } else {
    const bg = getBackdrop(v);
    const px = s * v.dpr;
    ctx.drawImage(bg.canvas, bg.left, bg.top, bg.canvas.width / px, bg.canvas.height / px);
  }
  drawGoalBack(ctx, true);
  drawGoalBack(ctx, false);

  const { me, cpu } = g.actors;
  shadow(ctx, g.keepers.me.x, GROUND - g.keepers.me.y, 34);
  shadow(ctx, g.keepers.cpu.x, GROUND - g.keepers.cpu.y, 34);
  shadow(ctx, me.x, GROUND - me.y, 40);
  shadow(ctx, cpu.x, GROUND - cpu.y, 40);
  shadow(ctx, g.ball.x, GROUND - g.ball.y, 24);

  drawKeeper(ctx, g.keepers.me, g);
  drawKeeper(ctx, g.keepers.cpu, g);
  const ballInNet = g.phase === "goal";
  if (ballInNet) drawBall(ctx, g);
  drawActor(ctx, cpu, g);
  drawActor(ctx, me, g);
  if (!ballInNet) drawBall(ctx, g);
  drawGoalFront(ctx, true);
  drawGoalFront(ctx, false);

  label(ctx, g.keepers.me.def.short.toUpperCase(), g.keepers.me.x, GROUND + 32, 17, "#dbe5ff");
  label(ctx, g.keepers.cpu.def.short.toUpperCase(), g.keepers.cpu.x, GROUND + 32, 17, "#dbe5ff");
  label(ctx, cpu.def.short.toUpperCase(), cpu.x, GROUND + 32, 22, "#ffffff");
  label(ctx, me.def.short.toUpperCase(), me.x, GROUND + 32, 22, SUN);

  // freccia sopra di te
  const bounce = g.reducedMotion ? 0 : Math.sin(g.clock * 5) * 3;
  const ay = me.y - 176 + bounce;
  if (me.stun <= 0 && me.armed <= 0) {
    ctx.fillStyle = SUN;
    ctx.strokeStyle = "#141a4a";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(me.x - 12, ay);
    ctx.lineTo(me.x + 12, ay);
    ctx.lineTo(me.x, ay + 14);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }

  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.max * 0.6)));
    ctx.fillStyle = p.color;
    if (p.round) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * 7 + p.size);
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;

  // palla sopra lo schermo: una freccia dice dov'è
  if (g.ball.y < topY + 40 && g.phase === "play") {
    const y = topY + 96 / s;
    ctx.fillStyle = CYAN;
    ctx.strokeStyle = "#141a4a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(g.ball.x, y - 16);
    ctx.lineTo(g.ball.x + 14, y + 6);
    ctx.lineTo(g.ball.x - 14, y + 6);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
}

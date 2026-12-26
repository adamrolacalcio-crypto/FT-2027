import type { Kit } from "./players";

/**
 * Caricature "testone" disegnate in SVG.
 * Ogni calciatore ha una descrizione a parole chiave (carnagione, capelli, barba, occhi…)
 * più piccole variazioni fisse ricavate dal suo id, così non esistono due facce uguali.
 */

const SKIN: Record<string, string> = {
  s1: "#fbd9c2",
  s2: "#f3c6a3",
  s3: "#e5ae84",
  s4: "#d09466",
  s5: "#b3754a",
  s6: "#945b38",
  s7: "#75462c",
  s8: "#593624",
};

const HAIR: Record<string, string> = {
  blk: "#231c1b",
  dkb: "#3d271c",
  brn: "#613d25",
  lbr: "#93653c",
  blo: "#e0b254",
  pla: "#f2e4b0",
  red: "#bd5a26",
  gry: "#8f8f92",
  wht: "#dcdcd8",
  pink: "#e58fb0",
};

const STYLES = [
  "bald", "buzz", "fade", "crop", "quiff", "side", "spiky", "curly", "afro", "longcurly", "long", "medium", "slick",
  "bun", "cornrows", "dreads", "twists", "longdreads", "mohawk", "mullet", "fringe", "sides", "r9", "thin",
] as const;
type Style = (typeof STYLES)[number];

const SHAPES: Record<string, { hw: number; jw: number; cw: number; chin: number }> = {
  oval: { hw: 59, jw: 49, cw: 24, chin: 191 },
  round: { hw: 63, jw: 57, cw: 33, chin: 188 },
  square: { hw: 60, jw: 56, cw: 38, chin: 190 },
  longf: { hw: 56, jw: 47, cw: 26, chin: 198 },
  slim: { hw: 57, jw: 44, cw: 18, chin: 193 },
};

const EYES = ["normal", "sleepy", "wide", "narrow", "keen"];
const EYE_COLORS: Record<string, string> = {
  ebrown: "#5b3219",
  eblue: "#4a93d6",
  egreen: "#5d9a5c",
  ehazel: "#96692f",
};
const BROWS = ["bthin", "bmid", "bthick"];
const NOSES = ["nsmall", "nmid", "nwide", "nlong", "nbig"];
const MOUTHS = ["smile", "grin", "calm", "smirk", "teeth", "shout", "sad"];
const BEARDS = ["stub", "short", "full", "goatee", "stache", "tuft", "strap"];
const FLAGS = [
  "angry", "raised", "lips", "goggles", "earring", "freckles", "scar", "mole", "cap", "helmet",
  "lines", "gaunt", "cheeks", "dimple", "bags", "bigears", "tattoo",
];

export interface FaceSpec {
  skin: string;
  style: Style;
  hair: string;
  shape: string;
  eyes: string;
  iris: string;
  brow: string;
  nose: string;
  mouth: string;
  beard: string | null;
  beardColor: string;
  band: string | null;
  tips: string | null;
  flags: Set<string>;
}

const BANDS: Record<string, string> = {
  white: "#f6f6f2",
  black: "#25282c",
  red: "#e0303b",
  blue: "#2a62d4",
  green: "#1f9d55",
};

export function parseFace(tokens: string): FaceSpec {
  const f: FaceSpec = {
    skin: SKIN.s3,
    style: "crop",
    hair: HAIR.dkb,
    shape: "oval",
    eyes: "normal",
    iris: EYE_COLORS.ebrown,
    brow: "bmid",
    nose: "nmid",
    mouth: "calm",
    beard: null,
    beardColor: "",
    band: null,
    tips: null,
    flags: new Set(),
  };
  for (const t of tokens.trim().split(/\s+/)) {
    if (SKIN[t]) f.skin = SKIN[t];
    else if (HAIR[t]) f.hair = HAIR[t];
    else if ((STYLES as readonly string[]).includes(t)) f.style = t as Style;
    else if (SHAPES[t]) f.shape = t;
    else if (EYES.includes(t)) f.eyes = t;
    else if (EYE_COLORS[t]) f.iris = EYE_COLORS[t];
    else if (BROWS.includes(t)) f.brow = t;
    else if (NOSES.includes(t)) f.nose = t;
    else if (MOUTHS.includes(t)) f.mouth = t;
    else if (BEARDS.includes(t)) f.beard = t;
    else if (FLAGS.includes(t)) f.flags.add(t);
    else if (t.startsWith("b-") && HAIR[t.slice(2)]) f.beardColor = HAIR[t.slice(2)];
    else if (t.startsWith("band-") && BANDS[t.slice(5)]) f.band = BANDS[t.slice(5)];
    else if (t.startsWith("tips-") && HAIR[t.slice(5)]) f.tips = HAIR[t.slice(5)];
    else throw new Error(`Parola chiave sconosciuta nella faccia: "${t}" in "${tokens}"`);
  }
  if (!f.beardColor) f.beardColor = f.hair === HAIR.pla || f.hair === HAIR.pink ? HAIR.dkb : f.hair;
  return f;
}

export function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `#${pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const n = (v: number) => Math.round(v * 10) / 10;

type Circle = [number, number, number];
type Seg = [number, number, number, number];

/** Espressioni durante la partita */
export type Mood = "normal" | "happy" | "sad" | "effort";

export interface FaceOptions {
  /** Maglia: se presente disegna anche collo e spalle */
  kit?: Kit;
  /** Quanto è girata la testa: 0 di fronte, positivo verso destra */
  look?: number;
  mood?: Mood;
}

export function faceSvg(id: string, tokens: string, opts: FaceOptions = {}): string {
  const f = parseFace(tokens);
  const mood = opts.mood ?? "normal";
  if (mood === "happy") {
    f.mouth = f.mouth === "teeth" ? "teeth" : "grin";
    f.flags.delete("angry");
    f.flags.add("raised");
  } else if (mood === "sad") {
    f.mouth = "sad";
    f.flags.delete("angry");
  } else if (mood === "effort") {
    f.mouth = "shout";
    f.flags.add("angry");
  }

  const seed = hash(id);
  const vary = (shift: number, amount: number) => (((seed >>> shift) & 15) / 15 - 0.5) * 2 * amount;
  let rng = seed || 1;
  const rand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  const base = SHAPES[f.shape];
  const hw = base.hw + vary(0, 1.8);
  const jw = base.jw + vary(4, 2.6) + (f.flags.has("cheeks") ? 4 : 0) - (f.flags.has("gaunt") ? 3 : 0);
  const cw = base.cw + vary(8, 2.4);
  const chin = base.chin + vary(12, 3);
  const L = 100 - hw;
  const R = 100 + hw;
  const look = opts.look ?? 0;

  const skin = f.skin;
  const dark = parseInt(skin.slice(1, 3), 16) < 0x9a;
  const shade = mix(skin, dark ? "#1d0a08" : "#8a3b1c", dark ? 0.42 : 0.38);
  const deep = mix(skin, "#260b07", dark ? 0.62 : 0.6);
  const light = mix(skin, "#fff3e2", dark ? 0.3 : 0.5);
  const edge = mix(skin, "#1a0906", 0.74);
  const hc = f.hair;
  const hairLight = mix(hc, "#ffffff", hc === HAIR.blk ? 0.2 : 0.26);
  const hairDark = mix(hc, "#0a0405", 0.42);
  const hairEdge = mix(hc, "#0a0405", 0.68);

  const head =
    `M100 40C${n(100 + hw * 0.76)} 40 ${n(R)} 66 ${n(R)} 103C${n(R)} 128 ${n(100 + jw + 5)} 142 ${n(100 + jw)} 156` +
    `C${n(100 + jw - 5)} ${n(chin - 13)} ${n(100 + cw + 7)} ${n(chin)} 100 ${n(chin)}` +
    `C${n(100 - cw - 7)} ${n(chin)} ${n(100 - jw + 5)} ${n(chin - 13)} ${n(100 - jw)} 156C${n(100 - jw - 5)} 142 ${n(L)} 128 ${n(L)} 103C${n(L)} 66 ${n(100 - hw * 0.76)} 40 100 40Z`;

  /* ---------- Capelli ---------- */
  const st = `stroke="${hairEdge}" stroke-width="3" stroke-linejoin="round"`;
  const lines = (d: string, color: string, w: number, op: number) =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
  let ids = 0;

  /** Massa di capelli: ombra sulla fronte, sfumatura, luce in alto e ciocche tagliate sul bordo. */
  const mass = (d: string, locksUp = "", locksDown = "") => {
    const cid = `m${ids++}`;
    return (
      `<g clip-path="url(#h)"><path d="${d}" transform="translate(${n(2 - look * 0.2)} 7)" fill="${deep}" opacity=".5" filter="url(#b3)"/></g>` +
      `<clipPath id="${cid}"><path d="${d}"/></clipPath>` +
      `<path d="${d}" fill="url(#hg)" ${st}/>` +
      `<g clip-path="url(#${cid})">` +
      (locksDown ? lines(locksDown, hairDark, 2.6, 0.7) : "") +
      (locksUp ? lines(locksUp, hairLight, 2.2, 0.75) : "") +
      `<ellipse cx="82" cy="38" rx="34" ry="11" fill="#fff" opacity="${hc === HAIR.blk ? 0.13 : 0.22}" filter="url(#b4)"/></g>`
    );
  };

  const dome = (vol: number, y0 = 104) =>
    `M${n(L - 2)} ${y0}C${n(L - 5)} ${n(64 - vol * 0.5)} ${n(100 - hw * 0.74)} ${n(37 - vol)} 100 ${n(37 - vol)}` +
    `C${n(100 + hw * 0.74)} ${n(37 - vol)} ${n(R + 5)} ${n(64 - vol * 0.5)} ${n(R + 2)} ${y0}`;
  const line = (y: number, y0 = 104) =>
    `L${n(R - 5)} ${y0}Q${n(R - 7)} 86 ${n(R - 15)} 77Q100 ${n(y * 2 - 77)} ${n(L + 15)} 77Q${n(L + 7)} 86 ${n(L + 5)} ${y0}Z`;
  const top = (vol: number, y: number) =>
    `M${n(L + 1)} 82C${n(L - 4)} ${n(56 - vol * 0.4)} ${n(100 - hw * 0.72)} ${n(36 - vol)} 100 ${n(36 - vol)}` +
    `C${n(100 + hw * 0.72)} ${n(36 - vol)} ${n(R + 4)} ${n(56 - vol * 0.4)} ${n(R - 1)} 82Q${n(R - 7)} 75 ${n(R - 14)} 74` +
    `Q100 ${n(y * 2 - 74)} ${n(L + 14)} 74Q${n(L + 7)} 75 ${n(L + 1)} 82Z`;
  /** Lati sfumati: pieni in alto, spariscono verso le orecchie. */
  const sides = (op: number, y = 66) =>
    `<g clip-path="url(#h)"><path d="${dome(0, 116)}${line(y, 116)}" fill="url(#hf)" opacity="${op}" filter="url(#b1)"/></g>`;
  /** Rasato: colore uniforme con attaccatura morbida. */
  const shaved = (op: number, y = 66) =>
    `<g clip-path="url(#h)"><path d="${dome(0)}${line(y)}" fill="${hc}" opacity="${op}" filter="url(#b1)"/>` +
    `<ellipse cx="80" cy="54" rx="26" ry="9" fill="#fff" opacity=".1" filter="url(#b4)"/></g>`;

  /** Ricci: unione di cerchi con un contorno unico e una virgola di luce su ognuno. */
  const blob = (circles: Circle[], shadow = false) => {
    const draw = (extra: number) =>
      circles.map(([x, y, r]) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r + extra)}"/>`).join("");
    const curl = (k: number, a0: number) =>
      circles
        .map(([x, y, r]) => {
          const q = r * k;
          return `M${n(x + Math.cos(a0) * q)} ${n(y + Math.sin(a0) * q)}A${n(q)} ${n(q)} 0 0 1 ${n(x + Math.cos(a0 + 1.7) * q)} ${n(y + Math.sin(a0 + 1.7) * q)}`;
        })
        .join("");
    return (
      (shadow ? `<g clip-path="url(#h)" fill="${deep}" opacity=".45" filter="url(#b3)" transform="translate(0 7)">${draw(0)}</g>` : "") +
      `<g fill="${hairEdge}">${draw(2.6)}</g><g fill="${hc}">${draw(0)}</g>` +
      lines(curl(0.72, 0.4), hairDark, 2.6, 0.75) +
      lines(curl(0.62, 3.6), hairLight, 2.4, 0.7)
    );
  };

  /** Treccine e dread: capsule con luce e nodi. */
  const locks = (segs: Seg[], w: number, tips?: string | null) => {
    const path = segs.map(([a, b, c, d]) => `M${n(a)} ${n(b)}L${n(c)} ${n(d)}`).join("");
    const part = (from: number, to: number, dx = 0) =>
      segs
        .map(([a, b, c, d]) => `M${n(a + (c - a) * from + dx)} ${n(b + (d - b) * from)}L${n(a + (c - a) * to + dx)} ${n(b + (d - b) * to)}`)
        .join("");
    let s = `<path d="${path}" stroke="${hairEdge}" stroke-width="${w + 4.6}"/><path d="${path}" stroke="${hc}" stroke-width="${w}"/>`;
    if (tips) s += `<path d="${part(0.6, 1)}" stroke="${tips}" stroke-width="${w}"/>`;
    s += `<path d="${part(0.05, 0.95)}" stroke="${hairEdge}" stroke-width="${w * 0.8}" stroke-dasharray="1.6 6" stroke-linecap="butt" opacity=".55"/>`;
    s += `<path d="${part(0.1, 0.85, -w * 0.22)}" stroke="#fff" stroke-opacity=".26" stroke-width="2.4"/>`;
    return `<g fill="none" stroke-linecap="round">${s}</g>`;
  };

  let back = "";
  let front = "";

  const arc = (from: number, to: number, count: number, rx: number, ry: number, cy: number, r: number): Circle[] => {
    const out: Circle[] = [];
    for (let i = 0; i < count; i++) {
      const a = ((from + ((to - from) * i) / (count - 1)) * Math.PI) / 180;
      out.push([100 + Math.cos(a) * rx, cy + Math.sin(a) * ry, r + (i % 2 ? 1.6 : -0.6)]);
    }
    return out;
  };
  const backMass = (d: string, strands: string) =>
    `<path d="${d}" fill="${hairDark}" ${st}/>` + lines(strands, mix(hc, "#ffffff", 0.06), 3, 0.55);

  switch (f.style) {
    case "bald":
      break;
    case "buzz":
      front = shaved(0.86);
      break;
    case "fade":
      front =
        sides(0.95) +
        mass(
          top(6, 65),
          `M${n(L + 14)} 62Q${n(L + 22)} 44 90 35M82 66Q86 46 104 33M104 66Q108 46 124 38M124 68Q130 52 140 48`,
          `M${n(L + 24)} 68Q${n(L + 32)} 50 98 36M94 68Q98 48 114 35M114 68Q120 50 134 43`,
        );
      break;
    case "crop": {
      let e = "";
      const x0 = R - 7;
      const x1 = L + 7;
      const teeth = 9;
      for (let i = 1; i <= teeth; i++) {
        const xa = x0 + ((x1 - x0) * (i - 0.45)) / teeth;
        const xb = x0 + ((x1 - x0) * i) / teeth;
        const arcY = Math.abs(i / teeth - 0.5) * 12;
        e += `Q${n(xa + 3)} ${n(66 + arcY)} ${n(xa - 2)} ${n(70.5 + arcY + vary(i * 2, 2.5))}Q${n(xb + 2)} ${n(66 + arcY)} ${n(xb)} ${n(63.5 + arcY)}`;
      }
      front =
        sides(0.95) +
        mass(
          `M${n(L)} 86C${n(L - 6)} 50 ${n(100 - hw * 0.72)} 27 100 27C${n(100 + hw * 0.72)} 27 ${n(R + 6)} 50 ${n(R)} 86L${n(x0)} 72${e}Z`,
          "M66 70Q66 52 76 42M82 70Q84 50 92 36M100 70Q100 50 104 34M118 70Q118 50 118 38M134 72Q134 56 130 46",
          "M74 72Q74 54 84 40M91 72Q92 52 98 36M109 72Q109 52 111 36M126 72Q126 54 124 42",
        );
      break;
    }
    case "quiff":
      front =
        sides(0.95) +
        mass(
          `M${n(L)} 86C${n(L - 8)} 46 62 18 106 13C146 9 ${n(R + 13)} 40 ${n(R)} 86Q${n(R - 4)} 68 ${n(R - 17)} 63Q104 76 ${n(L + 18)} 61Q${n(L + 5)} 68 ${n(L)} 86Z`,
          "M62 60Q72 30 108 21M78 64Q90 38 124 28M96 67Q110 46 138 38M114 67Q126 54 146 52",
          "M70 62Q82 34 116 24M87 66Q100 42 132 33M105 67Q118 50 143 45M56 64Q62 40 84 26",
        );
      break;
    case "side":
      front =
        sides(0.95) +
        mass(
          `M${n(L - 1)} 92C${n(L - 9)} 48 66 22 102 21C144 20 ${n(R + 10)} 50 ${n(R + 1)} 92Q${n(R - 4)} 76 ${n(R - 12)} 69Q106 88 72 55Q${n(L + 10)} 64 ${n(L - 1)} 92Z`,
          "M76 52Q104 76 144 66M80 44Q108 62 146 56M88 36Q116 46 144 47M62 56Q54 66 50 80",
          "M78 48Q106 69 146 61M84 40Q112 54 146 51M98 30Q122 34 140 41M68 52Q58 60 52 74",
        ) +
        lines("M72 54Q76 38 90 27", edge, 2, 0.55);
      break;
    case "spiky": {
      let pts = `M${n(L)} 86`;
      const spikes = 8;
      for (let i = 0; i < spikes; i++) {
        const t = (i + 0.5) / spikes;
        const x = L + hw * 2 * t;
        const lift = Math.sin(Math.PI * t);
        const lean = (t - 0.5) * 16;
        pts += `Q${n(x - 5)} ${n(48 - lift * 18)} ${n(x + lean)} ${n(44 - lift * 33 + vary(i * 3, 4))}Q${n(x + 4)} ${n(50 - lift * 20)} ${n(L + (hw * 2 * (i + 1)) / spikes)} ${n(62 - lift * 25)}`;
      }
      front =
        sides(0.95) +
        mass(
          `${pts}L${n(R)} 86Q${n(R - 8)} 74 ${n(R - 16)} 71Q100 62 ${n(L + 16)} 71Q${n(L + 8)} 74 ${n(L)} 86Z`,
          "M64 68Q62 52 60 42M84 66Q80 44 80 30M104 66V26M122 66Q124 46 130 32M138 70Q142 56 146 48",
          "M74 68Q70 48 70 36M94 66Q92 42 92 28M113 66Q114 42 118 29M131 68Q134 50 139 40",
        );
      break;
    }
    case "curly":
      front =
        sides(0.95) +
        blob(
          [
            [100, 44, 22], [76, 50, 17], [124, 50, 17],
            ...arc(196, 344, 9, hw - 4, 42, 74, 11.5),
            ...arc(202, 338, 7, hw - 17, 24, 74, 11),
          ],
          true,
        );
      break;
    case "afro":
      back = blob([[100, 80, hw + 8], ...arc(156, 384, 15, hw + 9, 60, 84, 19)]);
      front = blob([[100, 44, 20], ...arc(200, 340, 7, hw - 12, 36, 72, 14), ...arc(188, 352, 10, hw - 7, 22, 74, 10.5)], true);
      break;
    case "longcurly": {
      const drop: Circle[] = [];
      for (let i = 0; i < 7; i++) {
        drop.push([L - 9 + (i % 2) * 7, 90 + i * 16, 15.5], [R + 9 - (i % 2) * 7, 90 + i * 16, 15.5]);
      }
      back = blob([[100, 90, hw + 4], ...arc(178, 362, 12, hw + 6, 56, 80, 18), ...drop]);
      front = blob(
        [[100, 46, 20], [78, 50, 16], [122, 50, 16], ...arc(186, 354, 9, hw - 5, 32, 78, 12.5), [L + 1, 94, 9.5], [R - 1, 94, 9.5]],
        true,
      );
      break;
    }
    case "long":
      back = backMass(
        `M${n(L - 12)} 208C${n(L - 24)} 140 ${n(L - 18)} 24 100 24C${n(R + 18)} 24 ${n(R + 24)} 140 ${n(R + 12)} 208Q100 186 ${n(L - 12)} 208Z`,
        `M${n(L - 6)} 120Q${n(L - 6)} 170 ${n(L - 2)} 200M${n(R + 6)} 120Q${n(R + 6)} 170 ${n(R + 2)} 200M${n(L + 4)} 150V198M${n(R - 4)} 150V198`,
      );
      front =
        mass(
          `M102 37C80 46 ${n(L + 12)} 66 ${n(L + 7)} 118Q${n(L + 2)} 148 ${n(L - 9)} 164C${n(L - 20)} 96 ${n(L - 10)} 24 102 24Z`,
          `M90 32Q${n(L + 4)} 52 ${n(L - 2)} 118M97 36Q${n(L + 14)} 58 ${n(L + 4)} 116`,
          `M94 30Q${n(L - 2)} 48 ${n(L - 6)} 126M94 40Q${n(L + 10)} 56 ${n(L + 1)} 126`,
        ) +
        mass(
          `M98 37C120 46 ${n(R - 12)} 66 ${n(R - 7)} 118Q${n(R - 2)} 148 ${n(R + 9)} 164C${n(R + 20)} 96 ${n(R + 10)} 24 98 24Z`,
          `M110 32Q${n(R - 4)} 52 ${n(R + 2)} 118M103 36Q${n(R - 14)} 58 ${n(R - 4)} 116`,
          `M106 30Q${n(R + 2)} 48 ${n(R + 6)} 126M106 40Q${n(R - 10)} 56 ${n(R - 1)} 126`,
        );
      break;
    case "medium":
      back = backMass(
        `M${n(L + 2)} 90C${n(L - 13)} 120 ${n(L - 4)} 150 ${n(L + 6)} 172Q${n(L + 12)} 162 ${n(L + 20)} 178L${n(R - 20)} 178Q${n(R - 12)} 162 ${n(R - 6)} 172C${n(R + 4)} 150 ${n(R + 13)} 120 ${n(R - 2)} 90Z`,
        `M${n(L)} 130Q${n(L + 2)} 150 ${n(L + 8)} 164M${n(R)} 130Q${n(R - 2)} 150 ${n(R - 8)} 164`,
      );
      front = mass(
        `M84 43C70 54 ${n(L + 14)} 68 ${n(L + 9)} 90Q${n(L + 5)} 108 ${n(L - 5)} 116Q${n(L - 3)} 104 ${n(L - 5)} 96C${n(L - 9)} 58 ${n(L + 6)} 20 98 18C${n(R - 2)} 18 ${n(R + 11)} 58 ${n(R + 6)} 98Q${n(R + 4)} 108 ${n(R + 6)} 120Q${n(R - 5)} 110 ${n(R - 8)} 92C${n(R - 13)} 76 122 72 84 43Z`,
        `M92 36Q122 52 ${n(R - 8)} 80M99 27Q130 38 ${n(R - 1)} 78M76 42Q${n(L + 12)} 56 ${n(L + 5)} 90M84 30Q${n(L + 8)} 42 ${n(L)} 84`,
        `M88 40Q118 58 ${n(R - 11)} 84M96 31Q128 44 ${n(R - 4)} 80M106 23Q134 32 ${n(R + 2)} 76M80 35Q${n(L + 9)} 50 ${n(L + 2)} 90`,
      );
      break;
    case "slick":
      front = mass(
        `${dome(8)}${line(60)}`,
        `M66 68Q68 46 86 32M82 63Q84 45 95 30M98 61Q98 44 103 30M114 62Q114 45 112 31M130 67Q130 48 120 33M${n(L + 5)} 80Q${n(L + 8)} 52 72 38`,
        `M74 65Q76 46 90 31M90 62Q91 44 99 30M106 61Q106 44 108 30M122 64Q122 46 116 32M${n(R - 7)} 82Q${n(R - 8)} 54 130 39`,
      );
      break;
    case "bun":
      back =
        `<circle cx="${n(100 - look)}" cy="20" r="18" fill="url(#hg)" ${st}/>` +
        lines(`M${n(90 - look)} 26Q${n(98 - look)} 10 ${n(110 - look)} 14M${n(94 - look)} 30Q${n(104 - look)} 18 ${n(114 - look)} 22`, hairLight, 2.2, 0.7);
      front =
        mass(
          `${dome(7)}${line(60)}`,
          `M${n(L + 10)} 76Q70 44 94 31M78 64Q86 44 98 31M106 61Q104 46 102 32M126 66Q118 46 107 31M${n(R - 8)} 80Q138 46 112 32`,
          `M68 68Q78 44 96 31M92 62Q95 46 100 32M116 63Q111 46 104 31`,
        ) + lines(`M${n(86 - look * 0.6)} 32Q100 40 ${n(114 - look * 0.6)} 32`, hairEdge, 4, 0.9);
      break;
    case "cornrows": {
      const rows = [-44, -32, -20, -8, 4, 16, 28, 40];
      const row = (x: number) =>
        `M${n(100 + x)} ${n(68 + Math.abs(x) * 0.3)}Q${n(100 + x * 1.02)} 48 ${n(100 + x * 0.62)} ${n(36 + Math.abs(x) * 0.12)}`;
      front =
        mass(`${dome(3)}${line(62)}`) +
        `<path d="${rows.map(row).join("")}" fill="none" stroke="${mix(skin, hc, 0.35)}" stroke-width="2.6" stroke-linecap="round"/>` +
        `<path d="${rows.map((x) => row(x + 6)).join("")}" fill="none" stroke="${hairLight}" stroke-width="5" stroke-dasharray="1.6 4" opacity=".4"/>`;
      break;
    }
    case "twists": {
      const segs: Seg[] = [];
      for (let k = 0; k < 2; k++)
        for (let i = 0; i < 9 - k; i++) {
          const t = (i + k * 0.5) / 8;
          const x = L + 8 + (hw * 2 - 16) * t;
          const lift = Math.sin(Math.PI * t);
          segs.push([x, 62 + k * 7 - lift * 12, x + (t - 0.5) * 18 + vary(i, 3), 42 + k * 9 - lift * 26]);
        }
      front = sides(0.95) + `<path d="${top(0, 66)}" fill="${hc}"/>` + locks(segs, 10, f.tips);
      break;
    }
    case "dreads":
    case "longdreads": {
      const long = f.style === "longdreads";
      const segs: Seg[] = [];
      const len = long ? 106 : 50;
      for (let i = 0; i < 4; i++) {
        segs.push([L + 4 - i * 4, 70 + i * 4, L - 6 - i * 3 + (i % 2) * 5, 92 + len - i * 9]);
        segs.push([R - 4 + i * 4, 70 + i * 4, R + 6 + i * 3 - (i % 2) * 5, 92 + len - i * 9]);
      }
      back = `<path d="${dome(9)}Z" fill="${hc}" ${st}/>` + locks(segs, 11, f.tips);
      const fr: Seg[] = [];
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const x = L + 7 + (hw * 2 - 14) * t;
        fr.push([100 + (x - 100) * 0.42, 34, x, 68 + Math.abs(t - 0.5) * 28 + vary(i, 3)]);
      }
      front =
        `<g clip-path="url(#h)"><path d="${top(9, 66)}" transform="translate(0 9)" fill="${deep}" opacity=".5" filter="url(#b3)"/></g>` +
        `<path d="${top(9, 58)}" fill="${hc}"/>` +
        locks(fr, 10.5, long ? null : f.tips);
      break;
    }
    case "mohawk":
      front =
        sides(0.8) +
        mass(
          `M${n(L + 14)} 76C${n(L + 4)} 48 62 26 82 20Q86 12 92 17Q98 7 105 14Q113 8 116 18C136 24 ${n(R - 4)} 48 ${n(R - 14)} 76Q100 60 ${n(L + 14)} 76Z`,
          "M70 68Q70 46 82 28M86 65Q86 44 94 22M102 64Q102 42 105 20M118 65Q120 46 116 25M130 69Q134 52 128 36",
          "M78 67Q78 44 88 25M94 64Q94 42 99 18M110 64Q112 44 111 22M124 67Q128 48 122 30",
        );
      break;
    case "mullet":
      back = backMass(
        `M${n(L + 2)} 96Q${n(L - 14)} 150 ${n(L - 6)} 206Q${n(L + 14)} 192 ${n(L + 30)} 208L${n(R - 30)} 208Q${n(R - 14)} 192 ${n(R + 6)} 206Q${n(R + 14)} 150 ${n(R - 2)} 96Z`,
        `M${n(L - 2)} 130Q${n(L - 4)} 170 ${n(L)} 198M${n(R + 2)} 130Q${n(R + 4)} 170 ${n(R)} 198`,
      );
      front = mass(
        `${dome(10, 114)}${line(64, 114)}`,
        `M68 66Q72 42 90 29M88 63Q92 42 100 28M108 62Q110 42 108 28M128 66Q126 44 114 29M${n(L + 3)} 92Q${n(L + 6)} 56 72 38`,
        `M78 64Q82 42 95 28M98 62V28M118 63Q118 42 111 28M${n(R - 3)} 92Q${n(R - 6)} 56 128 38`,
      );
      break;
    case "fringe": {
      let e = "";
      const x0 = R - 8;
      const span = hw * 2 - 16;
      for (let i = 0; i < 6; i++) {
        const xa = x0 - (span * i) / 6;
        const xb = x0 - (span * (i + 1)) / 6;
        e += `Q${n(xa - 3)} ${n(88 + vary(i * 3, 4))} ${n((xa + xb) / 2 - 5)} ${n(91 + vary(i * 4, 3))}Q${n(xb + 5)} 84 ${n(xb)} ${n(i === 5 ? 86 : 76)}`;
      }
      front = mass(
        `${dome(12, 110)}L${n(R - 5)} 108Q${n(R - 4)} 92 ${n(R - 8)} 82${e}Q${n(L + 4)} 94 ${n(L + 5)} 108Z`,
        `M94 30Q66 46 58 84M99 30Q84 52 78 84M105 30Q104 54 98 84M110 31Q124 52 118 84M114 33Q142 50 138 82M88 27Q${n(L + 6)} 38 ${n(L + 1)} 88`,
        `M97 30Q76 48 68 86M102 30Q94 54 88 86M108 31Q114 54 108 86M112 32Q134 52 128 86M112 27Q${n(R - 6)} 38 ${n(R - 1)} 88`,
      );
      break;
    }
    case "sides":
      front =
        shaved(0.16, 58) +
        `<g clip-path="url(#h)"><path d="M${n(L - 6)} 124C${n(L - 9)} 98 ${n(L - 3)} 74 ${n(L + 13)} 60C${n(L + 10)} 84 ${n(L + 9)} 102 ${n(L + 7)} 120Z" fill="${hc}" filter="url(#b1)"/>` +
        `<path d="M${n(R + 6)} 124C${n(R + 9)} 98 ${n(R + 3)} 74 ${n(R - 13)} 60C${n(R - 10)} 84 ${n(R - 9)} 102 ${n(R - 7)} 120Z" fill="${hc}" filter="url(#b1)"/></g>`;
      break;
    case "r9":
      front =
        shaved(0.24) +
        `<g clip-path="url(#h)"><path d="M70 72Q76 44 100 43Q124 44 130 72Q100 86 70 72Z" fill="${hc}" filter="url(#b1)"/></g>`;
      break;
    case "thin":
      front = mass(
        `${dome(5)}L${n(R - 5)} 104Q${n(R - 6)} 82 ${n(R - 11)} 68Q${n(R - 20)} 48 121 53Q100 68 79 53Q${n(L + 20)} 48 ${n(L + 11)} 68Q${n(L + 6)} 82 ${n(L + 5)} 104Z`,
        `M80 52Q82 42 90 34M94 58Q95 44 100 33M110 57Q110 44 110 33M122 50Q120 41 116 35M${n(L + 3)} 88Q${n(L + 5)} 60 66 44`,
        `M87 55Q89 42 95 33M102 59V33M116 54Q115 42 113 34M${n(R - 3)} 88Q${n(R - 5)} 60 134 44`,
      );
      break;
  }

  /* ---------- Barba ---------- */
  const bc = f.beardColor;
  const bl = mix(bc, "#ffffff", 0.24);
  const bd = mix(bc, "#0a0405", 0.45);
  const cheek =
    `M${n(L - 6)} 112L${n(L + 6)} 114Q${n(L + 11)} 146 78 150Q90 146 100 147Q110 146 122 150Q${n(R - 11)} 146 ${n(R - 6)} 114L${n(R + 6)} 112L${n(R + 6)} 214L${n(L - 6)} 214Z`;
  const FULL =
    `M${n(L - 1)} 112C${n(L - 5)} 158 ${n(100 - jw - 3)} ${n(chin + 12)} 100 ${n(chin + 14)}C${n(100 + jw + 3)} ${n(chin + 12)} ${n(R + 5)} 158 ${n(R + 1)} 112L${n(R - 6)} 114Q${n(R - 12)} 145 122 149Q110 144 100 146Q90 144 78 149Q${n(L + 12)} 145 ${n(L + 6)} 114Z`;
  /** Peli: trattini che seguono la mandibola, tagliati sulla forma della barba. */
  const bristles = (count: number, len: number, clip: string) => {
    let a = "";
    let b = "";
    for (let i = 0; i < count; i++) {
      const x = L + rand() * hw * 2;
      const y = 122 + rand() * (chin + 10 - 122);
      const dx = ((x - 100) / hw) * -2.4 + (rand() - 0.5) * 2;
      const d = `M${n(x)} ${n(y)}l${n(dx)} ${n(len * (0.7 + rand() * 0.6))}`;
      if (i % 2) a += d;
      else b += d;
    }
    return `<g clip-path="url(#${clip})">${lines(b, bd, 1.5, 0.55)}${lines(a, bl, 1.3, 0.5)}</g>`;
  };
  let beard = "";
  let beardClip = "";
  const soft = (d: string, op: number, blur = "b2") =>
    `<g clip-path="url(#h)"><path d="${d}" fill="${bc}" opacity="${op}" filter="url(#${blur})"/></g>`;
  const GOATEE = "M78 152Q88 146 100 148Q112 146 122 152Q128 170 117 186Q100 197 83 186Q72 170 78 152Z";
  if (f.beard === "stub") beard = soft(cheek, dark ? 0.46 : 0.34, "b3");
  if (f.beard === "short") {
    beardClip = `<clipPath id="br"><path d="${cheek}"/></clipPath>`;
    beard = soft(cheek, 0.86) + `<g clip-path="url(#h)">${bristles(90, 5, "br")}</g>`;
  }
  if (f.beard === "full") {
    beardClip = `<clipPath id="br"><path d="${FULL}"/></clipPath>`;
    beard =
      `<path d="${FULL}" fill="${bc}" stroke="${mix(bc, "#0a0405", 0.6)}" stroke-width="2.6" stroke-linejoin="round"/>` +
      `<g clip-path="url(#br)"><ellipse cx="86" cy="176" rx="26" ry="14" fill="#fff" opacity=".1" filter="url(#b4)"/></g>` +
      bristles(130, 8, "br");
  }
  if (f.beard === "goatee") {
    beardClip = `<clipPath id="br"><path d="${GOATEE}"/></clipPath>`;
    beard = soft(GOATEE, 0.92, "b1") + bristles(120, 5, "br");
  }
  if (f.beard === "stache")
    beard =
      `<path d="M73 160Q80 147 100 150Q120 147 127 160Q113 157 100 157Q87 157 73 160Z" fill="${bc}" stroke="${mix(bc, "#0a0405", 0.5)}" stroke-width="2" stroke-linejoin="round"/>` +
      lines("M80 157L86 150M90 156L93 150M110 156L107 150M120 157L114 150", bl, 1.6, 0.6);
  if (f.beard === "tuft") beard = soft("M90 177Q100 172 110 177Q110 191 100 196Q90 191 90 177Z", 0.95, "b1");
  if (f.beard === "strap")
    beard = soft(
      `M${n(L - 6)} 112L${n(L + 5)} 114Q${n(L + 8)} 160 82 178Q100 184 118 178Q${n(R - 8)} 160 ${n(R - 5)} 114L${n(R + 6)} 112L${n(R + 6)} 214L${n(L - 6)} 214Z`,
      0.9,
      "b1",
    );

  /* ---------- Bocca ---------- */
  const mw = 21 + vary(20, 2.6);
  const lipUp = mix(skin, "#7d2f2c", dark ? 0.3 : 0.34);
  const lipLow = mix(skin, "#a8483f", dark ? 0.28 : 0.3);
  const lipLight = mix(lipLow, "#ffffff", 0.35);
  const fullLips = f.flags.has("lips") ? 1.5 : 1;
  const my = 163;
  let mouth = "";
  /** Labbra chiuse: cl/cr quanto salgono gli angoli, dip quanto scende la linea centrale. */
  const lips = (cl: number, cr: number, dip: number, w = mw) => {
    const xl = 100 - w;
    const xr = 100 + w;
    const mid = `Q100 ${n(my + dip)} ${n(xl)} ${n(my - cl)}`;
    return (
      `<path d="M${n(xl)} ${n(my - cl)}Q${n(100 - w * 0.4)} ${n(my - 5.5 * fullLips - cl * 0.2)} 100 ${n(my - 3.4 * fullLips)}Q${n(100 + w * 0.4)} ${n(my - 5.5 * fullLips - cr * 0.2)} ${n(xr)} ${n(my - cr)}${mid}Z" fill="${lipUp}"/>` +
      `<path d="M${n(xl + 3)} ${n(my - cl + 0.5)}Q100 ${n(my + dip + 10.5 * fullLips)} ${n(xr - 3)} ${n(my - cr + 0.5)}Q100 ${n(my + dip)} ${n(xl + 3)} ${n(my - cl + 0.5)}Z" fill="${lipLow}"/>` +
      `<ellipse cx="97" cy="${n(my + dip * 0.5 + 4.2 * fullLips)}" rx="${n(w * 0.34)}" ry="1.5" fill="${lipLight}" opacity=".5"/>` +
      `<path d="M${n(xl - 1)} ${n(my - cl - 0.5)}Q100 ${n(my + dip)} ${n(xr + 1)} ${n(my - cr - 0.5)}" fill="none" stroke="${edge}" stroke-width="2.6" stroke-linecap="round"/>` +
      `<ellipse cx="100" cy="${n(my + dip * 0.5 + 12 * fullLips)}" rx="${n(w * 0.55)}" ry="3" fill="${shade}" opacity=".6" filter="url(#b2)"/>`
    );
  };
  switch (f.mouth) {
    case "smile":
      mouth = lips(5, 5, 9);
      break;
    case "smirk":
      mouth = lips(-1, 7, 5, mw * 0.95);
      break;
    case "sad":
      mouth = lips(-7, -7, -7, mw * 0.9);
      break;
    case "grin":
    case "teeth": {
      const w = mw + 5;
      const th = f.mouth === "teeth" ? 13 : 10;
      mouth =
        `<path d="M${n(100 - w - 2)} 155Q${n(100 - w * 0.4)} 152 100 155Q${n(100 + w * 0.4)} 152 ${n(100 + w + 2)} 155Q${n(100 + w - 3)} 183 100 183Q${n(100 - w + 3)} 183 ${n(100 - w - 2)} 155Z" fill="${lipLow}"/>` +
        `<path d="M${n(100 - w)} 157Q100 163 ${n(100 + w)} 157Q${n(100 + w - 5)} 179 100 179Q${n(100 - w + 5)} 179 ${n(100 - w)} 157Z" fill="#5a1218" stroke="${edge}" stroke-width="2.6" stroke-linejoin="round"/>` +
        `<path d="M${n(100 - w + 3)} 158.6Q100 164 ${n(100 + w - 3)} 158.6L${n(100 + w - 8)} ${157 + th}Q100 ${163 + th} ${n(100 - w + 8)} ${157 + th}Z" fill="#fffdf8"/>` +
        `<path d="M${n(100 - w * 0.5)} 161V${156 + th}M${n(100 - w * 0.25)} 162V${159 + th}M100 162V${160 + th}M${n(100 + w * 0.25)} 162V${159 + th}M${n(100 + w * 0.5)} 161V${156 + th}" stroke="#d9cfc4" stroke-width="1.2"/>` +
        (f.mouth === "grin" ? `<path d="M88 175.5Q100 169 112 175.5Q100 181 88 175.5Z" fill="#dd6d76"/>` : "") +
        lines(`M${n(100 - w - 7)} 150Q${n(100 - w - 9)} 158 ${n(100 - w - 4)} 164M${n(100 + w + 7)} 150Q${n(100 + w + 9)} 158 ${n(100 + w + 4)} 164`, deep, 2, 0.4);
      break;
    }
    case "shout":
      mouth =
        `<ellipse cx="100" cy="169" rx="${n(mw * 0.8 + 3)}" ry="15.5" fill="${lipLow}"/>` +
        `<ellipse cx="100" cy="169" rx="${n(mw * 0.8)}" ry="12.4" fill="#5a1218" stroke="${edge}" stroke-width="2.4"/>` +
        `<path d="M${n(100 - mw * 0.62)} 161Q100 156 ${n(100 + mw * 0.62)} 161L${n(100 + mw * 0.5)} 165.5Q100 167 ${n(100 - mw * 0.5)} 165.5Z" fill="#fffdf8"/>` +
        `<path d="M${n(100 - mw * 0.5)} 176Q100 168 ${n(100 + mw * 0.5)} 176Q100 183 ${n(100 - mw * 0.5)} 176Z" fill="#dd6d76"/>`;
      break;
    default:
      mouth = lips(0.5 + vary(24, 1.5), 0.5 + vary(28, 1.5), 2.5);
  }

  /* ---------- Naso ---------- */
  const NW: Record<string, [number, number]> = { nsmall: [9.5, 137], nmid: [12, 140], nwide: [17, 140], nlong: [11.5, 145], nbig: [15.5, 145] };
  const [nw0, ny] = NW[f.nose];
  const nw = nw0 + vary(18, 1.3);
  const nose =
    `<path d="M103 104Q${n(108)} ${ny - 18} ${n(100 + nw)} ${ny - 2}Q${n(100 + nw * 0.6)} ${ny + 7} 100 ${ny + 6}Z" fill="${shade}" opacity=".6" filter="url(#b2)"/>` +
    `<path d="M96 102Q94 ${ny - 16} 96 ${ny - 6}" fill="none" stroke="${light}" stroke-width="5" stroke-linecap="round" opacity=".45" filter="url(#b2)"/>` +
    `<ellipse cx="100" cy="${ny + 8}" rx="${n(nw * 0.9)}" ry="3.6" fill="${deep}" opacity=".32" filter="url(#b2)"/>` +
    `<path d="M${n(100 - nw * 0.78)} ${ny - 7}Q${n(100 - nw - 4)} ${ny - 2} ${n(100 - nw * 0.9)} ${ny + 4}Q${n(100 - nw * 0.6)} ${ny + 6} ${n(100 - nw * 0.36)} ${ny + 3.5}Q100 ${ny + 8.5} ${n(100 + nw * 0.36)} ${ny + 3.5}Q${n(100 + nw * 0.6)} ${ny + 6} ${n(100 + nw * 0.9)} ${ny + 4}Q${n(100 + nw + 4)} ${ny - 2} ${n(100 + nw * 0.78)} ${ny - 7}" fill="none" stroke="${deep}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<ellipse cx="${n(100 - nw * 0.5)}" cy="${ny + 3}" rx="${n(nw * 0.22)}" ry="1.9" fill="${edge}" opacity=".75"/><ellipse cx="${n(100 + nw * 0.5)}" cy="${ny + 3}" rx="${n(nw * 0.22)}" ry="1.9" fill="${edge}" opacity=".75"/>` +
    `<ellipse cx="97" cy="${ny - 4}" rx="${n(nw * 0.36)}" ry="3.8" fill="${light}" opacity=".75" filter="url(#b1)"/>`;

  /* ---------- Occhi e sopracciglia ---------- */
  const ex = 25.5 + vary(22, 1.6);
  const ey = 113 + vary(14, 1.8);
  const EY: Record<string, [number, number, number, number, number]> = {
    // larghezza, alto, basso, angolo interno, angolo esterno
    normal: [16.5, 12, 8.6, 2.5, -0.5],
    sleepy: [16.5, 8.6, 8, 2, 1.5],
    wide: [16.8, 14.2, 10.6, 2, 0],
    narrow: [16.5, 9.2, 7, 2, -0.8],
    keen: [16.8, 10.2, 7.6, 4, -2.2],
  };
  const [w, hu, hd, inY, outY] = mood === "happy" ? [16.5, 10.5, 4.5, 3, 1] : EY[f.eyes];
  let defs = "";
  let eyes = "";
  const gaze = Math.sign(look) * 2.6;
  for (const s of [-1, 1]) {
    // girando la testa l'occhio lontano si stringe un po'
    const far = Math.sign(look) === s ? 1 - Math.abs(look) * 0.012 : 1;
    const cx = 100 + s * ex * (Math.sign(look) === s ? 1 - Math.abs(look) * 0.009 : 1);
    const ww = w * far;
    const inn = cx - s * ww;
    const out = cx + s * ww;
    const up = `M${n(inn)} ${n(ey + inY)}C${n(cx - s * ww * 0.58)} ${n(ey - hu * 1.3)} ${n(cx + s * ww * 0.52)} ${n(ey - hu * 1.34)} ${n(out)} ${n(ey + outY)}`;
    const shape = `${up}C${n(cx + s * ww * 0.6)} ${n(ey + hd * 1.3)} ${n(cx - s * ww * 0.5)} ${n(ey + hd * 1.34)} ${n(inn)} ${n(ey + inY)}Z`;
    const cid = s < 0 ? "a" : "b";
    const ix = cx - s * 1.2 + gaze;
    const iy = ey + 0.4 + (mood === "sad" ? 1.6 : 0);
    defs += `<clipPath id="${cid}"><path d="${shape}"/></clipPath>`;
    eyes +=
      `<ellipse cx="${n(cx)}" cy="${n(ey - 2)}" rx="${n(ww + 5)}" ry="${n(hu + 6)}" fill="${shade}" opacity=".5" filter="url(#b3)"/>` +
      `<path d="${shape}" fill="#fdfcfa"/>` +
      `<g clip-path="url(#${cid})"><circle cx="${n(ix)}" cy="${n(iy)}" r="8.6" fill="${mix(f.iris, "#000000", 0.55)}"/><circle cx="${n(ix)}" cy="${n(iy)}" r="7.3" fill="url(#i)"/>` +
      `<circle cx="${n(ix)}" cy="${n(iy)}" r="3.8" fill="#0d0706"/>` +
      `<path d="${up}" fill="none" stroke="#3a1c14" stroke-width="7" opacity=".28"/>` +
      `<circle cx="${n(ix - 2.8)}" cy="${n(iy - 3)}" r="2.5" fill="#fff"/><circle cx="${n(ix + 2.8)}" cy="${n(iy + 3)}" r="1.2" fill="#fff" opacity=".8"/></g>` +
      `<path d="${shape}" fill="none" stroke="${edge}" stroke-width="1.6" opacity=".7"/>` +
      `<path d="${up}" fill="none" stroke="${mix(edge, "#120806", 0.5)}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M${n(inn + s * 3)} ${n(ey - hu * 0.62 - 3)}Q${n(cx)} ${n(ey - hu - 6.5)} ${n(out - s * 1)} ${n(ey - hu * 0.5 - 3.5)}" fill="none" stroke="${deep}" stroke-width="1.8" stroke-linecap="round" opacity=".6"/>` +
      (f.flags.has("bags") || f.flags.has("lines")
        ? `<path d="M${n(inn + s * 3)} ${n(ey + hd + 4)}Q${n(cx)} ${n(ey + hd + 9.5)} ${n(out - s * 3)} ${n(ey + hd + 3)}" fill="none" stroke="${deep}" stroke-width="1.8" stroke-linecap="round" opacity=".5"/>`
        : "");
  }
  const bt = { bthin: 4, bmid: 6.4, bthick: 9 }[f.brow] ?? 6.4;
  const by = ey - Math.max(hu, 10.5) - 8.5 - (f.flags.has("raised") ? 4.5 : 0) + vary(26, 1.2);
  const tilt = mood === "sad" ? -6 : f.flags.has("angry") ? 6.5 : vary(6, 1.4);
  const browColor = dark ? "#170f0d" : mix(f.beardColor, "#160b08", f.hair === HAIR.blo || f.hair === HAIR.pla ? 0.4 : 0.3);
  let brows = "";
  for (const s of [-1, 1]) {
    const xi = 100 + s * 10.5;
    const xo = 100 + s * 43;
    const yi = by + 3 + tilt;
    const yo = by + 4 - tilt * 0.35;
    const xm = 100 + s * 29;
    const ym = by - 4.5;
    brows += `<path d="M${n(xi)} ${n(yi - bt * 0.45)}Q${n(xm)} ${n(ym - bt * 0.55)} ${n(xo)} ${n(yo)}Q${n(xm)} ${n(ym + bt * 0.6)} ${n(xi + s * 0.5)} ${n(yi + bt * 0.55)}Q${n(xi - s * 1.6)} ${n(yi)} ${n(xi)} ${n(yi - bt * 0.45)}Z" fill="${browColor}" stroke="${browColor}" stroke-width="1.2" stroke-linejoin="round"/>`;
    let hairs = "";
    for (let i = 0; i < 6; i++) {
      const t = 0.06 + i * 0.13;
      const x = xi + (xo - xi) * t;
      const y = yi + (yo - yi) * t - Math.sin(Math.PI * Math.min(1, t * 1.1)) * 4.4;
      hairs += `M${n(x)} ${n(y + bt * 0.3)}l${n(s * 3.4)} ${n(-bt * 0.62)}`;
    }
    brows += lines(hairs, mix(browColor, "#ffffff", 0.24), 1.1, 0.55);
  }

  /* ---------- Volume del viso ---------- */
  const relief =
    `<g clip-path="url(#h)">` +
    // lato in ombra
    `<path d="${head}" fill="none" stroke="${shade}" stroke-width="20" opacity=".45" filter="url(#b4)"/>` +
    `<ellipse cx="${n(R - 2 + look * 0.4)}" cy="126" rx="19" ry="60" fill="${shade}" opacity=".6" filter="url(#b4)"/>` +
    // zigomi, tempie, mento
    `<ellipse cx="${n(L + 14)}" cy="147" rx="13" ry="19" transform="rotate(-24 ${n(L + 14)} 147)" fill="${shade}" opacity="${f.flags.has("gaunt") ? 0.75 : 0.32}" filter="url(#b4)"/>` +
    `<ellipse cx="${n(R - 14)}" cy="147" rx="13" ry="19" transform="rotate(24 ${n(R - 14)} 147)" fill="${shade}" opacity="${f.flags.has("gaunt") ? 0.85 : 0.42}" filter="url(#b4)"/>` +
    `<ellipse cx="${n(88 + look * 0.5)}" cy="77" rx="30" ry="12" fill="${light}" opacity=".5" filter="url(#b4)"/>` +
    `<ellipse cx="${n(L + 23 + look)}" cy="130" rx="13" ry="7" fill="${light}" opacity=".5" filter="url(#b3)"/>` +
    `<ellipse cx="${n(R - 25 + look)}" cy="130" rx="11" ry="6" fill="${light}" opacity=".32" filter="url(#b3)"/>` +
    `<ellipse cx="${n(98 + look)}" cy="${n(chin - 9)}" rx="12" ry="5.5" fill="${light}" opacity=".45" filter="url(#b3)"/>` +
    (dark
      ? ""
      : `<ellipse cx="${n(L + 20 + look)}" cy="138" rx="13" ry="8" fill="#e8483f" opacity=".17" filter="url(#b3)"/><ellipse cx="${n(R - 20 + look)}" cy="138" rx="13" ry="8" fill="#e8483f" opacity=".17" filter="url(#b3)"/>`) +
    (f.style === "bald" || f.style === "sides"
      ? `<ellipse cx="80" cy="54" rx="20" ry="8" transform="rotate(-18 80 54)" fill="#fff" opacity="${dark ? 0.3 : 0.55}" filter="url(#b3)"/>`
      : "") +
    `</g>`;

  /* ---------- Segni e accessori ---------- */
  let extra = "";
  let over = "";
  if (f.flags.has("lines"))
    extra += lines(
      `M74 ${n(ey + 22)}Q70 ${n(ey + 34)} ${n(100 - mw - 6)} ${my - 2}M126 ${n(ey + 22)}Q130 ${n(ey + 34)} ${n(100 + mw + 6)} ${my - 2}M78 82Q100 78 122 82M96 96V102M104 96V102`,
      deep,
      1.9,
      0.42,
    );
  if (f.flags.has("dimple")) extra += lines(`M${n(100 - mw - 9)} 156Q${n(100 - mw - 12)} 161 ${n(100 - mw - 9)} 166M${n(100 + mw + 9)} 156Q${n(100 + mw + 12)} 161 ${n(100 + mw + 9)} 166`, deep, 2, 0.5);
  if (f.flags.has("freckles")) {
    let dots = "";
    for (let i = 0; i < 18; i++) {
      const s = i % 2 ? 1 : -1;
      dots += `<circle cx="${n(100 + s * (18 + rand() * 28))}" cy="${n(130 + rand() * 13)}" r="${n(1 + rand() * 0.8)}"/>`;
    }
    extra += `<g fill="#a5552c" opacity=".5">${dots}</g>`;
  }
  if (f.flags.has("scar"))
    extra += lines("M128 126L145 154", mix(skin, "#a0403a", 0.45), 5, 0.8) + lines("M128 126L145 154M131 137L139 133M136 146L145 142", deep, 1.8, 0.75);
  if (f.flags.has("mole")) extra += `<circle cx="126" cy="150" r="2.2" fill="${deep}"/>`;
  if (f.flags.has("goggles"))
    extra += `<g fill="#ffb52e" fill-opacity=".42" stroke="#15181d" stroke-width="5"><rect x="55" y="96" width="42" height="34" rx="14"/><rect x="103" y="96" width="42" height="34" rx="14"/></g><path d="M62 104Q70 99 80 101M110 104Q118 99 128 101" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".75"/><path d="M55 110L${n(L - look)} 106M145 110L${n(R - look)} 106" stroke="#15181d" stroke-width="6"/>`;
  if (f.band) {
    const yb = f.style === "long" || f.style === "longcurly" || f.style === "longdreads" ? 60 : 64;
    const bandPath = `M${n(L - 1)} ${yb + 24}Q100 ${yb - 12} ${n(R + 1)} ${yb + 24}L${n(R + 1)} ${yb + 13}Q100 ${yb - 25} ${n(L - 1)} ${yb + 13}Z`;
    over += `<path d="${bandPath}" fill="${f.band}" stroke="${mix(f.band, "#0a0c14", 0.7)}" stroke-width="2.6" stroke-linejoin="round"/>` + lines(`M${n(L + 12)} ${yb + 12}Q90 ${yb - 6} 118 ${yb - 3}`, "#ffffff", 2.4, 0.4);
  }
  if (f.flags.has("cap"))
    over +=
      `<path d="${dome(8, 86)}Q100 58 ${n(L - 2)} 86Z" fill="#1c2f63" stroke="#0b142f" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M100 29V64M74 36Q66 52 64 72M126 36Q134 52 136 72" fill="none" stroke="#0b142f" stroke-width="1.8" opacity=".6"/>` +
      `<path d="M${n(L + 4)} 82Q100 52 ${n(R - 4)} 82Q${n(R + 12)} 95 ${n(R - 2)} 98Q100 72 ${n(L + 2)} 98Q${n(L - 12)} 95 ${n(L + 4)} 82Z" fill="#294694" stroke="#0b142f" stroke-width="3" stroke-linejoin="round"/>`;
  if (f.flags.has("helmet"))
    over +=
      `<path d="M${n(L - 5)} 120C${n(L - 10)} 60 58 26 100 26C142 26 ${n(R + 10)} 60 ${n(R + 5)} 120L${n(R - 7)} 122Q${n(R - 8)} 88 ${n(R - 18)} 78Q100 60 ${n(L + 18)} 78Q${n(L + 8)} 88 ${n(L + 7)} 122Z" fill="#20242c" stroke="#090b10" stroke-width="3" stroke-linejoin="round"/>` +
      `<path d="M76 34Q70 50 70 70M100 28V64M124 34Q130 50 130 70M${n(L + 2)} 84Q50 60 66 46M${n(R - 2)} 84Q150 60 134 46" fill="none" stroke="#4a5262" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M58 52Q74 34 98 32" fill="none" stroke="#fff" stroke-width="3" opacity=".3" stroke-linecap="round"/>`;

  /* ---------- Orecchie ---------- */
  const er = f.flags.has("bigears") ? 1.25 : 1;
  const ear = (s: number) => {
    const x = 100 + s * (hw + 2) + (Math.sign(look) === -s ? look * 0.75 : look * 0.2);
    return (
      `<ellipse cx="${n(x)}" cy="117" rx="${n(10.5 * er)}" ry="${n(16 * er)}" fill="${mix(skin, shade, s > 0 ? 0.45 : 0.15)}" stroke="${edge}" stroke-width="2.8"/>` +
      `<path d="M${n(x + s * 3.4)} 107Q${n(x + s * 7)} 116 ${n(x + s * 1.6)} 127M${n(x + s * 1)} 111Q${n(x - s * 4)} 117 ${n(x + s * 0.6)} 123" fill="none" stroke="${deep}" stroke-width="2.2" stroke-linecap="round" opacity=".6"/>` +
      (f.flags.has("earring") ? `<circle cx="${n(x - s)}" cy="${n(117 + 16 * er)}" r="3.6" fill="#fff" stroke="#8fa3c4" stroke-width="1.6"/>` : "")
    );
  };
  // di tre quarti l'orecchio vicino sta davanti alla testa
  const nearEar = look !== 0 ? ear(-Math.sign(look)) : "";
  const farEars = look !== 0 ? ear(Math.sign(look)) : ear(-1) + ear(1);

  /* ---------- Busto ---------- */
  let bust = "";
  if (opts.kit) {
    const kt = opts.kit;
    const sh = "M10 244C12 216 44 207 72 200L128 200C156 207 188 216 190 244Z";
    const kd = mix(kt.primary, "#070b1c", 0.42);
    bust =
      `<clipPath id="k"><path d="${sh}"/></clipPath>` +
      `<path d="${sh}" fill="${kt.primary}"/>` +
      `<g clip-path="url(#k)">` +
      (kt.stripes ? `<g fill="${kt.stripes}">${[24, 58, 92, 126, 160].map((x) => `<rect x="${x - 2}" y="195" width="17" height="50"/>`).join("")}</g>` : "") +
      `<ellipse cx="172" cy="236" rx="34" ry="34" fill="${kd}" opacity=".5" filter="url(#b4)"/><ellipse cx="100" cy="206" rx="46" ry="14" fill="${kd}" opacity=".6" filter="url(#b4)"/>` +
      `<ellipse cx="48" cy="218" rx="24" ry="7" transform="rotate(-20 48 218)" fill="#fff" opacity=".22" filter="url(#b3)"/>` +
      `<path d="M40 244Q42 228 34 214M160 244Q158 228 166 214" fill="none" stroke="${kd}" stroke-width="2.4" opacity=".7"/></g>` +
      `<path d="${sh}" fill="none" stroke="${mix(kt.primary, "#070b1c", 0.72)}" stroke-width="3"/>` +
      `<path d="M78 172V203Q100 222 122 203V172Z" fill="${mix(skin, shade, 0.55)}" stroke="${edge}" stroke-width="2.6"/>` +
      `<ellipse cx="100" cy="${n(chin + 6)}" rx="28" ry="11" fill="${deep}" opacity=".55" filter="url(#b3)"/>` +
      (f.flags.has("tattoo") ? lines("M83 190Q88 196 85 204M88 188Q94 196 91 207M113 190Q117 198 114 206M118 188V200", "#1f2a3a", 2, 0.65) : "") +
      `<path d="M72 200Q100 234 128 200" fill="none" stroke="${mix(kt.trim, "#070b1c", 0.72)}" stroke-width="11"/><path d="M72 200Q100 234 128 200" fill="none" stroke="${kt.trim}" stroke-width="7"/>`;
  }

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" width="400" height="480">` +
    `<defs>` +
    [1, 2, 3, 4].map((i) => `<filter id="b${i}" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${[1, 2, 3.4, 7][i - 1]}"/></filter>`).join("") +
    `<radialGradient id="s" cx=".4" cy=".36" r=".78"><stop offset="0" stop-color="${mix(skin, light, 0.42)}"/><stop offset=".55" stop-color="${skin}"/><stop offset="1" stop-color="${mix(skin, shade, 0.7)}"/></radialGradient>` +
    `<linearGradient id="hg" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="${mix(hc, hairLight, 0.75)}"/><stop offset=".45" stop-color="${hc}"/><stop offset="1" stop-color="${mix(hc, hairDark, 0.75)}"/></linearGradient>` +
    `<linearGradient id="hf" gradientUnits="userSpaceOnUse" x1="0" y1="56" x2="0" y2="114"><stop offset="0" stop-color="${hc}"/><stop offset=".45" stop-color="${hc}" stop-opacity=".78"/><stop offset="1" stop-color="${hc}" stop-opacity=".08"/></linearGradient>` +
    `<radialGradient id="i" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="${mix(f.iris, "#fff2cf", 0.42)}"/><stop offset=".6" stop-color="${f.iris}"/><stop offset="1" stop-color="${mix(f.iris, "#000000", 0.35)}"/></radialGradient>` +
    `<clipPath id="h"><path d="${head}"/></clipPath>${defs}${beardClip}</defs>` +
    back +
    bust +
    farEars +
    `<path d="${head}" fill="url(#s)"/>` +
    relief +
    `<path d="${head}" fill="none" stroke="${edge}" stroke-width="3"/>` +
    `<g transform="translate(${n(look * 0.6)} 0)">${beard}</g>` +
    `<g transform="translate(${look} 0)"><g transform="translate(0 ${n((chin - 194) * 0.45)})">${mouth}</g>${nose}${eyes}${brows}${extra}</g>` +
    front +
    nearEar +
    over +
    `</svg>`
  );
}

const uriCache = new Map<string, string>();

export function faceUri(id: string, tokens: string, opts: FaceOptions = {}): string {
  const key = `${id}|${opts.look ?? 0}|${opts.mood ?? ""}|${opts.kit ? opts.kit.primary + opts.kit.trim : ""}`;
  let uri = uriCache.get(key);
  if (!uri) {
    uri = `data:image/svg+xml,${encodeURIComponent(faceSvg(id, tokens, opts))}`;
    uriCache.set(key, uri);
  }
  return uri;
}

import type { GameEvent } from "./engine";

let ctx: AudioContext | null = null;
let muted = false;

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return;
  }
  try {
    const AC: typeof AudioContext | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

export function setMuted(m: boolean) {
  muted = m;
}

function tone(
  type: OscillatorType,
  from: number,
  to: number,
  dur: number,
  vol: number,
  delay = 0,
  vibrato = 0,
) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  if (vibrato > 0) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = 28;
    lg.gain.value = vibrato;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.02);
  }
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function whistle(delay = 0, dur = 0.32) {
  tone("square", 2250, 2200, dur, 0.035, delay, 90);
}

export function playEvent(ev: GameEvent) {
  if (muted || !ctx) return;
  if (ctx.state === "suspended") void ctx.resume();
  switch (ev) {
    case "kick":
      tone("sine", 210, 70, 0.12, 0.32);
      tone("triangle", 520, 180, 0.05, 0.08);
      break;
    case "super":
      tone("sawtooth", 180, 60, 0.45, 0.12);
      tone("sine", 900, 120, 0.4, 0.2);
      tone("triangle", 1400, 300, 0.3, 0.08, 0.03);
      break;
    case "ready":
      tone("triangle", 440, 880, 0.18, 0.12);
      tone("triangle", 660, 1320, 0.24, 0.12, 0.1);
      break;
    case "head":
      tone("sine", 300, 150, 0.08, 0.26);
      break;
    case "bounce":
      tone("sine", 150, 80, 0.07, 0.12);
      break;
    case "jump":
      tone("sine", 260, 420, 0.09, 0.05);
      break;
    case "slide":
      tone("sawtooth", 260, 90, 0.18, 0.05);
      break;
    case "tackle":
      tone("triangle", 240, 70, 0.16, 0.24);
      break;
    case "save":
      tone("sine", 130, 60, 0.14, 0.32);
      tone("triangle", 380, 200, 0.06, 0.1);
      break;
    case "post":
      tone("triangle", 980, 900, 0.22, 0.18);
      tone("sine", 1960, 1880, 0.16, 0.06);
      break;
    case "whistle":
      whistle();
      break;
    case "goal":
      whistle(0, 0.45);
      tone("triangle", 523, 523, 0.22, 0.14, 0.12);
      tone("triangle", 659, 659, 0.22, 0.14, 0.26);
      tone("triangle", 784, 784, 0.22, 0.14, 0.4);
      tone("triangle", 1047, 1047, 0.5, 0.16, 0.54);
      break;
    case "end":
      whistle(0, 0.25);
      whistle(0.32, 0.25);
      whistle(0.64, 0.6);
      break;
  }
}

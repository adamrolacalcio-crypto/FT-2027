import { useCallback, useEffect, useRef, useState } from "react";
import { initAudio, playEvent, setMuted } from "../game/audio";
import { createGame, DURATION, NO_INPUT, step } from "../game/engine";
import type { Actor, Game, GameEvent, Input, MatchMode, Phase, Side } from "../game/engine";
import type { Link } from "../game/net";
import type { KeeperDef, Kits, PlayerDef } from "../game/players";
import { REWARDS } from "../game/progress";
import { computeView, followCamera, preloadHeads, render } from "../game/render";
import type { View } from "../game/render";
import { packSnap, Playback } from "../game/sync";
import { cn } from "../utils/cn";
import {
  btnPrimary,
  btnSecondary,
  FaceChip,
  GemIcon,
  IconBack,
  IconLeft,
  IconMuted,
  IconPause,
  IconPlay,
  IconRight,
  IconSound,
  Portrait,
} from "./ui";

interface Props {
  me: PlayerDef;
  cpu: PlayerDef;
  meGk: KeeperDef;
  cpuGk: KeeperDef;
  kits: Kits;
  mode: MatchMode;
  /** gemme possedute, già comprese quelle appena vinte */
  gems: number;
  onResult: (won: boolean) => void;
  onRematch: () => void;
  onNewOpponent: () => void;
  onExit: () => void;
  /** solo online */
  link?: Link | null;
  match?: number;
  peerGone?: boolean;
  rematch?: { mine: boolean; theirs: boolean };
}

interface Hud {
  me: number;
  cpu: number;
  secs: number;
  phase: Phase;
  golden: boolean;
  bannerTitle: string | null;
  bannerSub: string;
  bannerTone: Side | "neutral";
}

const KEYS: Record<string, "left" | "right" | "jump" | "kick" | "defend" | "power"> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ArrowUp: "jump",
  KeyW: "jump",
  Space: "kick",
  KeyE: "defend",
  KeyS: "defend",
  ArrowDown: "defend",
  KeyQ: "power",
};

/** Intervallo minimo tra due messaggi online (ms) */
const NET_INTERVAL = 24;

const formatTime = (secs: number) => `${Math.floor(secs / 60)}:${(secs % 60).toString().padStart(2, "0")}`;

type Touch = { x: number; jump: boolean; kick: boolean; defend: boolean; power: boolean };
const noTouch = (): Touch => ({ x: 0, jump: false, kick: false, defend: false, power: false });

/* ---------- Comandi touch ---------- */
/** Due frecce in un pezzo solo: si può passare da una all'altra senza staccare il dito. */
function MovePad({ onChange }: { onChange: (x: number) => void }) {
  const [dir, setDir] = useState(0);
  const pid = useRef<number | null>(null);
  const apply = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const d = e.clientX < r.left + r.width / 2 ? -1 : 1;
    setDir(d);
    onChange(d);
  };
  const release = (e: React.PointerEvent) => {
    if (pid.current !== e.pointerId) return;
    pid.current = null;
    setDir(0);
    onChange(0);
  };
  return (
    <div
      role="group"
      aria-label="Muoviti a sinistra o a destra"
      className="no-select pointer-events-auto flex gap-2"
      onPointerDown={(e) => {
        pid.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* il puntatore potrebbe non essere catturabile */
        }
        initAudio();
        apply(e);
      }}
      onPointerMove={(e) => {
        if (pid.current === e.pointerId) apply(e);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      {[-1, 1].map((s) => (
        <span
          key={s}
          className={cn(
            "flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-2xl border-2 border-chalk/70 text-chalk transition-transform",
            dir === s ? "scale-95 bg-chalk/70 text-night" : "bg-night/55",
          )}
        >
          {s < 0 ? <IconLeft className="h-9 w-9" /> : <IconRight className="h-9 w-9" />}
        </span>
      ))}
    </div>
  );
}

function PadButton({
  label,
  hint,
  className,
  buttonRef,
  coverRef,
  onChange,
}: {
  label: string;
  hint: string;
  className: string;
  buttonRef?: React.Ref<HTMLButtonElement>;
  coverRef?: React.Ref<HTMLSpanElement>;
  onChange: (down: boolean) => void;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label={hint}
      className={cn(
        "no-select pointer-events-auto relative flex h-[4.5rem] w-[4.5rem] items-center justify-center overflow-hidden rounded-full border-2 border-chalk font-display text-lg font-extrabold uppercase leading-none text-night active:scale-95",
        className,
      )}
      onPointerDown={(e) => {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          /* il puntatore potrebbe non essere catturabile */
        }
        initAudio();
        onChange(true);
      }}
      onPointerUp={() => onChange(false)}
      onPointerCancel={() => onChange(false)}
      onContextMenu={(e) => e.preventDefault()}
    >
      {coverRef && <span ref={coverRef} className="absolute inset-0 origin-bottom bg-night/65" style={{ transform: "scaleY(0)" }} />}
      <span className="relative">{label}</span>
    </button>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="rounded-md bg-chalk px-1.5 py-0.5 font-sans text-xs font-bold text-night">{children}</kbd>;
}

/** Metà del tabellone: faccia, nome e barra del super tiro. */
function TeamSide({
  player,
  kit,
  mine,
  barRef,
}: {
  player: PlayerDef;
  kit: Kits["me"];
  mine?: boolean;
  barRef: React.Ref<HTMLDivElement>;
}) {
  return (
    <div className={cn("flex min-w-0 flex-1 items-center gap-2", !mine && "flex-row-reverse")}>
      <FaceChip player={player} kit={kit} className="h-10 w-10 sm:h-12 sm:w-12" />
      <div className={cn("min-w-0 flex-1", !mine && "text-right")}>
        <p className="hidden truncate font-display text-xl font-extrabold uppercase leading-none text-chalk sm:block">{player.short}</p>
        <div
          className={cn("mt-1 h-2.5 overflow-hidden rounded-full bg-night ring-1 ring-chalk/40", !mine && "-scale-x-100")}
          role="presentation"
        >
          <div
            ref={barRef}
            className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#ff4f7b] to-sun"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </div>
    </div>
  );
}

export default function GameScreen({
  me,
  cpu,
  meGk,
  cpuGk,
  kits,
  mode,
  gems,
  onResult,
  onRematch,
  onNewOpponent,
  onExit,
  link = null,
  match = 0,
  peerGone = false,
  rematch,
}: Props) {
  const online = mode === "online";
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef<Game | null>(null);
  const keysRef = useRef<Set<string>>(new Set());
  const touchRef = useRef<Touch>(noTouch());
  const pausedRef = useRef(false);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const slideCover = useRef<HTMLSpanElement>(null);
  const powerCover = useRef<HTMLSpanElement>(null);
  const powerButton = useRef<HTMLButtonElement>(null);
  const myBar = useRef<HTMLDivElement>(null);
  const cpuBar = useRef<HTMLDivElement>(null);
  const powerHint = useRef<HTMLParagraphElement>(null);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const [paused, setPausedState] = useState(false);
  const [muted, setMutedState] = useState(false);
  const [stalled, setStalled] = useState(false);
  const [hud, setHud] = useState<Hud>({
    me: 0,
    cpu: 0,
    secs: DURATION,
    phase: "kickoff",
    golden: false,
    bannerTitle: null,
    bannerSub: "",
    bannerTone: "neutral",
  });

  const setPaused = useCallback(
    (v: boolean) => {
      keysRef.current.clear();
      touchRef.current = noTouch();
      // online non si può fermare l'altro giocatore
      if (online || gameRef.current?.phase === "end") return;
      pausedRef.current = v;
      setPausedState(v);
    },
    [online],
  );

  /* ---------- Ciclo di gioco ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const g = createGame({ me, cpu, meGk, cpuGk, kits, mode, reducedMotion });
    gameRef.current = g;
    pausedRef.current = false;
    preloadHeads([me, cpu, meGk, cpuGk]);

    /* Online: chi ospita calcola la partita, l'altro manda i comandi e la riproduce */
    const isGuest = link?.role === "guest";
    const playback = isGuest ? new Playback() : null;
    if (isGuest) {
      g.banner = null;
      g.events.length = 0;
    }
    const rival: Input = { ...NO_INPUT };
    // un tocco rapidissimo può arrivare e finire tra due fotogrammi: qui non si perde
    const tapped = { kick: false, defend: false, power: false };
    let lastHeard = performance.now();
    let isStalled = false;
    const offMessage = link?.onMessage((m) => {
      if (m.t === "s" && playback && m.m === match) {
        lastHeard = performance.now();
        playback.push(m, g);
      } else if (m.t === "i" && !isGuest) {
        lastHeard = performance.now();
        rival.mx = m.x;
        rival.jump = m.b[0] === "1";
        rival.kick = m.b[1] === "1";
        rival.defend = m.b[2] === "1";
        rival.power = m.b[3] === "1";
        if (rival.kick) tapped.kick = true;
        if (rival.defend) tapped.defend = true;
        if (rival.power) tapped.power = true;
      }
    });
    let lastSent = 0;
    let sentInput = "";
    let outbox: GameEvent[] = [];
    let reported = false;

    const touch = window.matchMedia("(pointer: coarse)").matches;
    let view: View = computeView(wrap.clientWidth, wrap.clientHeight, 1, touch);
    const resize = () => {
      const cw = wrap.clientWidth;
      const ch = wrap.clientHeight;
      if (cw <= 0 || ch <= 0) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      view = computeView(cw, ch, dpr, touch);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const readInput = (): Input => {
      const t = touchRef.current;
      const on = (name: string) => {
        for (const code of keysRef.current) if (KEYS[code] === name) return true;
        return false;
      };
      return {
        mx: Math.max(-1, Math.min(1, (on("right") ? 1 : 0) - (on("left") ? 1 : 0) + t.x)),
        jump: on("jump") || t.jump,
        kick: on("kick") || t.kick,
        defend: on("defend") || t.defend,
        power: on("power") || t.power,
      };
    };

    const paintBar = (bar: HTMLDivElement | null, a: Actor) => {
      if (!bar) return;
      const level = a.armed > 0 ? a.armed / 6 : a.energy;
      bar.style.transform = `scaleX(${level.toFixed(3)})`;
      bar.classList.toggle("charged", a.armed > 0 || a.energy >= 1);
    };

    let raf = 0;
    let last = performance.now();
    let sig = "";
    const frame = (now: number) => {
      const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
      last = now;
      if (!pausedRef.current) {
        const input = readInput();
        if (playback && link) {
          const b = [input.jump, input.kick, input.defend, input.power].map((v) => (v ? "1" : "0")).join("");
          // il campo dell'ospite è specchiato
          const msg = `${-input.mx}${b}`;
          if (msg !== sentInput || now - lastSent > NET_INTERVAL * 2) {
            sentInput = msg;
            lastSent = now;
            link.send({ t: "i", x: -input.mx, b });
          }
          playback.advance(g, dt);
        } else if (link) {
          step(g, dt, input, {
            ...rival,
            kick: rival.kick || tapped.kick,
            defend: rival.defend || tapped.defend,
            power: rival.power || tapped.power,
          });
          tapped.kick = tapped.defend = tapped.power = false;
          outbox.push(...g.events);
          if (outbox.length > 0 || now - lastSent > NET_INTERVAL) {
            lastSent = now;
            link.send(packSnap(g, match, outbox));
            outbox = [];
          }
        } else {
          step(g, dt, input);
        }
        if (g.events.length) {
          for (const ev of new Set(g.events)) playEvent(ev);
          g.events.length = 0;
        }
        if (g.phase === "end" && !reported) {
          reported = true;
          onResultRef.current(g.score.me > g.score.cpu);
        }
      }
      if (link) {
        const quiet = now - lastHeard > 2000 && g.phase !== "end";
        if (quiet !== isStalled) {
          isStalled = quiet;
          setStalled(quiet);
        }
      }

      const a = g.actors.me;
      paintBar(myBar.current, a);
      paintBar(cpuBar.current, g.actors.cpu);
      const ready = a.energy >= 1 && a.armed <= 0;
      if (slideCover.current) slideCover.current.style.transform = `scaleY(${Math.min(1, a.slideCd / a.slideCdMax).toFixed(3)})`;
      if (powerCover.current) powerCover.current.style.transform = `scaleY(${a.armed > 0 ? 0 : (1 - a.energy).toFixed(3)})`;
      powerButton.current?.classList.toggle("charged", ready || a.armed > 0);
      if (powerHint.current) powerHint.current.style.opacity = g.phase === "play" && (ready || a.armed > 0) ? "1" : "0";

      followCamera(view, g, dt);
      render(ctx, g, view);

      const secs = Math.ceil(g.time);
      const bn = g.banner;
      const next = `${g.score.me}|${g.score.cpu}|${secs}|${g.phase}|${g.golden}|${bn ? bn.title + bn.sub : ""}`;
      if (next !== sig) {
        sig = next;
        setHud({
          me: g.score.me,
          cpu: g.score.cpu,
          secs,
          phase: g.phase,
          golden: g.golden,
          bannerTitle: bn ? bn.title : null,
          bannerSub: bn ? bn.sub : "",
          bannerTone: bn ? bn.tone : "neutral",
        });
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      offMessage?.();
      gameRef.current = null;
    };
  }, [me, cpu, meGk, cpuGk, kits, mode, link, match]);

  /* ---------- Tastiera ---------- */
  useEffect(() => {
    const keys = keysRef.current;
    const active = () => !pausedRef.current && gameRef.current?.phase !== "end";
    const down = (e: KeyboardEvent) => {
      if (e.code === "KeyP" || e.code === "Escape") {
        if (!e.repeat) setPaused(!pausedRef.current);
        return;
      }
      if (!active() || !KEYS[e.code]) return;
      e.preventDefault();
      initAudio();
      keys.add(e.code);
    };
    const up = (e: KeyboardEvent) => {
      if (KEYS[e.code] && active()) e.preventDefault();
      keys.delete(e.code);
    };
    const blur = () => {
      keys.clear();
      setPaused(true);
    };
    const vis = () => {
      if (document.hidden) blur();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    document.addEventListener("visibilitychange", vis);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      document.removeEventListener("visibilitychange", vis);
    };
  }, [setPaused]);

  const ended = hud.phase === "end";
  const won = hud.me > hud.cpu;

  useEffect(() => {
    if (ended || paused || peerGone) primaryRef.current?.focus();
  }, [ended, paused, peerGone]);
  useEffect(() => () => setMuted(false), []);

  const toggleMute = (e: React.MouseEvent<HTMLButtonElement>) => {
    const v = !muted;
    setMutedState(v);
    setMuted(v);
    e.currentTarget.blur();
  };

  const iconBtn =
    "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-night/75 text-chalk transition hover:bg-line active:translate-y-px disabled:opacity-40";
  const toneClass = hud.bannerTone === "me" ? "text-sun" : hud.bannerTone === "cpu" ? "text-[#ff8fab]" : "text-chalk";
  const overlay = "absolute inset-0 z-20 flex overflow-y-auto bg-night/75 p-3 sm:p-4";
  const dialog = "m-auto w-full rounded-3xl bg-panel p-5 text-center shadow-[0_20px_60px_rgba(5,10,60,.6)] sm:p-7";

  return (
    <div ref={wrapRef} className="relative h-dvh overflow-hidden bg-night">
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" role="img" aria-label={`Partita: ${me.name} contro ${cpu.name}`} />

      {/* Tabellone */}
      <header className="absolute inset-x-0 top-0 z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-2 p-2 sm:grid-cols-[5.5rem_minmax(0,1fr)_5.5rem] sm:p-3">
        <button type="button" className={iconBtn} onClick={onExit} aria-label="Esci dalla partita">
          <IconBack className="h-5 w-5" />
        </button>
        <div className="mx-auto flex w-full min-w-0 max-w-2xl items-center gap-2 rounded-2xl bg-night/80 p-1.5 sm:gap-4 sm:px-3">
          <TeamSide player={me} kit={kits.me} mine barRef={myBar} />
          <div className="shrink-0 text-center">
            <p
              className="font-display text-3xl font-extrabold leading-none tabular-nums text-chalk sm:text-4xl"
              aria-label={`Punteggio: tu ${hud.me}, avversario ${hud.cpu}`}
            >
              {hud.me} – {hud.cpu}
            </p>
            <p
              className={cn(
                "font-display text-lg font-bold leading-none tabular-nums",
                hud.golden ? "text-sun" : hud.secs <= 10 && !ended ? "text-[#ff8fab]" : "text-mist",
              )}
              aria-label={hud.golden ? "Golden gol" : `Tempo rimasto ${formatTime(hud.secs)}`}
            >
              {hud.golden ? "Golden gol" : formatTime(hud.secs)}
            </p>
          </div>
          <TeamSide player={cpu} kit={kits.cpu} barRef={cpuBar} />
        </div>
        <div className="flex shrink-0 justify-end gap-1.5">
          <button
            type="button"
            className={cn(iconBtn, "max-[430px]:hidden")}
            onClick={toggleMute}
            aria-label={muted ? "Attiva audio" : "Disattiva audio"}
            aria-pressed={muted}
          >
            {muted ? <IconMuted className="h-5 w-5" /> : <IconSound className="h-5 w-5" />}
          </button>
          {!online && (
            <button
              type="button"
              className={iconBtn}
              onClick={(e) => {
                e.currentTarget.blur();
                setPaused(!paused);
              }}
              disabled={ended}
              aria-label={paused ? "Riprendi" : "Pausa"}
            >
              {paused ? <IconPlay className="h-5 w-5" /> : <IconPause className="h-5 w-5" />}
            </button>
          )}
        </div>
      </header>

      {/* Super tiro pronto (tastiera) */}
      <p
        ref={powerHint}
        className="mouse-only pointer-events-none absolute left-1/2 top-[5.4rem] z-10 -translate-x-1/2 rounded-xl bg-night/80 px-4 py-2 text-base font-semibold text-sun transition-opacity"
        style={{ opacity: 0 }}
      >
        Super tiro pronto: premi <Kbd>Q</Kbd> e colpisci la palla
      </p>

      {/* Annunci */}
      <div aria-live="polite" className={cn("pointer-events-none absolute inset-x-0 top-[21%] z-10 flex justify-center px-4", "[@media(max-height:480px)]:top-[4.4rem]")}>
        {hud.bannerTitle && !ended && (
          <div key={hud.bannerTitle + hud.bannerSub} className="banner-in text-center">
            <p
              className={cn(
                "font-display font-extrabold uppercase italic leading-[0.9] [-webkit-text-stroke:2px_#0a1352] [paint-order:stroke_fill] [text-shadow:0_5px_0_#0a1352]",
                hud.phase === "goal" ? "text-7xl sm:text-9xl" : "text-5xl sm:text-7xl",
                "[@media(max-height:480px)]:text-5xl",
                toneClass,
              )}
            >
              {hud.bannerTitle}
            </p>
            <p className="mt-2 inline-block rounded-lg bg-night/80 px-3 py-1 text-base font-semibold text-chalk">{hud.bannerSub}</p>
          </div>
        )}
      </div>

      <p className="rotate-hint pointer-events-none absolute inset-x-0 top-[4.6rem] text-center text-xs font-medium text-chalk/90">
        In orizzontale vedi tutto il campo
      </p>

      {/* Comandi da tastiera */}
      <footer className="mouse-only pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 bg-night/70 px-4 py-2 text-sm text-chalk">
        <span className="flex items-center gap-1.5">
          <Kbd>A</Kbd> <Kbd>D</Kbd> muovi
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>W</Kbd> salta e colpisci di testa
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>Spazio</Kbd> tira
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>E</Kbd> scivolata
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>Q</Kbd> super tiro
        </span>
        {!online && (
          <span className="flex items-center gap-1.5">
            <Kbd>P</Kbd> pausa
          </span>
        )}
      </footer>

      {/* Comandi touch */}
      {!ended && !paused && !peerGone && (
        <div className="touch-only pointer-events-none absolute inset-x-0 bottom-0 z-10">
          <div className="flex items-end justify-between gap-3 px-3 pb-[max(0.6rem,env(safe-area-inset-bottom))]">
            <MovePad onChange={(x) => (touchRef.current.x = x)} />
            <div className="grid grid-cols-2 gap-2 landscape:flex">
              <PadButton
                label="Super"
                hint="Super tiro: quando la barra è piena, premi e poi colpisci la palla"
                className="bg-gradient-to-b from-[#ff9a3c] to-coral text-chalk"
                buttonRef={powerButton}
                coverRef={powerCover}
                onChange={(d) => (touchRef.current.power = d)}
              />
              <PadButton
                label="Difendi"
                hint="Difendi: scivolata sul pallone"
                className="bg-mint text-base"
                coverRef={slideCover}
                onChange={(d) => (touchRef.current.defend = d)}
              />
              <PadButton label="Tira" hint="Tira" className="bg-sun text-xl" onChange={(d) => (touchRef.current.kick = d)} />
              <PadButton label="Salta" hint="Salta" className="bg-gem text-xl" onChange={(d) => (touchRef.current.jump = d)} />
            </div>
          </div>
        </div>
      )}

      {/* Pausa */}
      {paused && !ended && (
        <div className={overlay}>
          <div role="dialog" aria-modal="true" aria-label="Partita in pausa" className={cn(dialog, "max-w-sm")}>
            <h2 className="font-display text-5xl font-extrabold uppercase italic leading-none text-chalk">Pausa</h2>
            <p className="mt-2 text-mist">
              {hud.me} – {hud.cpu} · {hud.golden ? "golden gol" : `${formatTime(hud.secs)} al termine`}
            </p>
            <div className="mt-5 flex flex-col gap-3">
              <button ref={primaryRef} type="button" className={btnPrimary} onClick={() => setPaused(false)}>
                Riprendi
              </button>
              <button type="button" className={btnSecondary} onClick={onExit}>
                Cambia squadra
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Online: l'altro non risponde o se n'è andato */}
      {stalled && !peerGone && !ended && (
        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-center px-4" aria-live="polite">
          <p className="rounded-xl bg-night/90 px-5 py-3 text-center text-chalk">Connessione lenta: aspetto {cpu.short}…</p>
        </div>
      )}
      {peerGone && !ended && (
        <div className={overlay}>
          <div role="dialog" aria-modal="true" aria-label="Avversario scollegato" className={cn(dialog, "max-w-sm")}>
            <h2 className="font-display text-4xl font-extrabold uppercase italic leading-none text-chalk">Partita interrotta</h2>
            <p className="mt-2 text-mist">
              Il tuo amico si è scollegato sul {hud.me} – {hud.cpu}. Questa partita non assegna gemme.
            </p>
            <button ref={primaryRef} type="button" className={cn(btnPrimary, "mt-6 w-full")} onClick={onExit}>
              Torna alla squadra
            </button>
          </div>
        </div>
      )}

      {/* Fine partita */}
      {ended && (
        <div className={overlay}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Risultato finale"
            className={cn(dialog, "rise-in max-w-md", "[@media(max-height:480px)]:max-w-2xl [@media(max-height:480px)]:p-4")}
          >
            <div className={cn("flex items-end justify-center gap-3", "[@media(max-height:480px)]:hidden")}>
              <Portrait player={me} kit={kits.me} className={cn("w-auto", won ? "h-36" : "h-24 opacity-75")} />
              <Portrait player={cpu} kit={kits.cpu} className={cn("w-auto", won ? "h-24 opacity-75" : "h-36")} />
            </div>
            <h2
              className={cn(
                "mt-3 font-display text-7xl font-extrabold uppercase italic leading-none",
                "[@media(max-height:480px)]:mt-0 [@media(max-height:480px)]:text-4xl",
                won ? "text-sun" : "text-[#ff8fab]",
              )}
            >
              {won ? "Hai vinto!" : "Hai perso"}
            </h2>
            <p className="mt-2 text-chalk">
              {me.short}{" "}
              <span className="font-display text-2xl font-extrabold tabular-nums">
                {hud.me} – {hud.cpu}
              </span>{" "}
              {cpu.short}
              {hud.golden && <span className="text-mist"> · golden gol</span>}
            </p>
            {won ? (
              <p className={cn("lock-in mt-4 flex items-center justify-center gap-2 rounded-2xl bg-night px-4 py-3 text-mist", "[@media(max-height:480px)]:mt-2 [@media(max-height:480px)]:py-1.5")}>
                <GemIcon className="h-7 w-7" />
                <span className="font-display text-3xl font-extrabold leading-none text-gem">+{REWARDS[mode]}</span>
                <span>
                  ora ne hai <span className="font-semibold text-chalk">{gems}</span>
                </span>
              </p>
            ) : (
              <p className="mt-3 text-mist">Le gemme vanno solo a chi vince. Ci riprovi?</p>
            )}
            <div
              className={cn(
                "mt-5 flex flex-col gap-3",
                "[@media(max-height:480px)]:mt-3 [@media(max-height:480px)]:flex-row [@media(max-height:480px)]:[&>button]:flex-1 [@media(max-height:480px)]:[&>button]:px-3",
              )}
            >
              {online ? (
                <>
                  <button ref={primaryRef} type="button" className={btnPrimary} disabled={peerGone || rematch?.mine} onClick={onRematch}>
                    {peerGone ? "Amico scollegato" : rematch?.mine ? "Aspetto l'amico…" : rematch?.theirs ? "Accetta la rivincita" : "Rivincita"}
                  </button>
                  <button type="button" className={btnSecondary} onClick={onExit}>
                    Esci
                  </button>
                </>
              ) : (
                <>
                  <button ref={primaryRef} type="button" className={btnPrimary} onClick={onRematch}>
                    Rivincita
                  </button>
                  <button type="button" className={btnSecondary} onClick={onNewOpponent}>
                    Nuovo avversario
                  </button>
                  <button type="button" className={btnSecondary} onClick={onExit}>
                    {won ? "Spendi le gemme" : "Cambia squadra"}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

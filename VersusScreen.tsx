import { useEffect, useMemo, useRef, useState } from "react";
import type { MatchMode } from "../game/engine";
import { PLAYERS } from "../game/players";
import type { KeeperDef, Kit, Kits, PlayerDef } from "../game/players";
import { REWARDS, tierOf } from "../game/progress";
import { cn } from "../utils/cn";
import { Backdrop, btnPrimary, btnSecondary, difficultyLabel, GemIcon, Portrait, statLine, TIER_BG } from "./ui";

interface Props {
  me: PlayerDef;
  cpu: PlayerDef;
  meGk: KeeperDef;
  cpuGk: KeeperDef;
  kits: Kits;
  mode: MatchMode;
  onStart: () => void;
  onBack: () => void;
}

const ONLINE_COUNTDOWN = 3;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function Fighter({
  player,
  keeper,
  kit,
  gkKit,
  tag,
  rival,
  rolling,
}: {
  player: PlayerDef;
  keeper: KeeperDef;
  kit: Kit;
  gkKit: Kit;
  tag: string;
  rival?: boolean;
  rolling?: boolean;
}) {
  return (
    <section
      className={cn("flex items-stretch overflow-hidden rounded-3xl bg-panel sm:flex-col", !rolling && rival && "lock-in")}
    >
      <div
        className="flex w-40 shrink-0 items-end justify-center pt-2 sm:w-auto sm:pt-5 [@media(max-height:480px)]:pt-1"
        style={{ background: TIER_BG[tierOf(player)] }}
      >
        <Portrait player={player} kit={kit} className="relative z-10 h-32 w-auto sm:h-56 [@media(max-height:480px)]:h-24" />
        <Portrait
          player={keeper}
          kit={gkKit}
          className={cn("-ml-10 h-24 w-auto sm:-ml-14 sm:h-40 [@media(max-height:480px)]:-ml-5 [@media(max-height:480px)]:h-[4.5rem]", rolling && "invisible")}
        />
      </div>
      <div className="flex min-w-0 flex-col justify-center p-3.5 sm:items-center sm:p-4 sm:text-center [@media(max-height:480px)]:p-2">
        <p className={cn("text-sm font-semibold", rival ? "text-[#ff9db5]" : "text-sun")}>{tag}</p>
        <h2
          className={cn(
            "font-display text-2xl font-extrabold uppercase italic leading-[0.95] sm:text-4xl [@media(max-height:480px)]:text-2xl",
            rolling ? "text-mist" : "text-chalk",
          )}
        >
          {player.name}
        </h2>
        <p className={cn("mt-1 text-sm text-mist", rolling && "invisible")}>{statLine(player)}</p>
        <p className={cn("mt-1 text-sm text-chalk", rolling && "invisible")}>
          In porta <span className="font-semibold">{keeper.short}</span> ({keeper.ovr})
        </p>
      </div>
    </section>
  );
}

export default function VersusScreen({ me, cpu, meGk, cpuGk, kits, mode, onStart, onBack }: Props) {
  const online = mode === "online";
  const instant = useMemo(() => online || prefersReducedMotion(), [online]);
  const [shown, setShown] = useState<PlayerDef>(() => {
    if (instant) return cpu;
    const pool = PLAYERS.filter((p) => p.id !== me.id && p.id !== cpu.id);
    return pool[Math.floor(Math.random() * pool.length)];
  });
  const [locked, setLocked] = useState(instant);
  const [count, setCount] = useState(ONLINE_COUNTDOWN);
  const startRef = useRef<HTMLButtonElement>(null);
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  // Sorteggio: le facce scorrono, rallentano e si fermano sull'avversario estratto
  useEffect(() => {
    if (instant) return;
    setLocked(false);
    const pool = PLAYERS.filter((p) => p.id !== me.id);
    let i = 0;
    let timer = 0;
    const tick = () => {
      i += 1;
      if (i >= 16) {
        setShown(cpu);
        setLocked(true);
        return;
      }
      setShown(pool[Math.floor(Math.random() * pool.length)]);
      timer = window.setTimeout(tick, 60 + i * i * 0.9);
    };
    timer = window.setTimeout(tick, 200);
    return () => window.clearTimeout(timer);
  }, [cpu, me.id, instant]);

  // Online si parte da soli, insieme
  useEffect(() => {
    if (!online) return;
    let left = ONLINE_COUNTDOWN;
    const id = window.setInterval(() => {
      left -= 1;
      setCount(left);
      if (left <= 0) {
        window.clearInterval(id);
        onStartRef.current();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [online]);

  useEffect(() => {
    if (locked && !online) startRef.current?.focus();
  }, [locked, online]);

  return (
    <main className="relative flex min-h-dvh flex-col">
      <Backdrop />
      <div className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-4 py-5 sm:px-6 sm:py-8 [@media(max-height:480px)]:py-3">
        <h1 className="text-center font-display text-3xl font-extrabold uppercase italic leading-none text-chalk sm:text-4xl [@media(max-height:480px)]:text-2xl">
          {online ? "Amico collegato" : locked ? "Ecco il tuo avversario" : "Sorteggio avversario…"}
        </h1>

        <div className="mt-5 grid items-center gap-3 sm:mt-7 sm:grid-cols-[1fr_auto_1fr] sm:gap-6 [@media(max-height:480px)]:mt-3">
          <Fighter player={me} keeper={meGk} kit={kits.me} gkKit={kits.meGk} tag="Tu" />
          <div
            aria-hidden="true"
            className="text-center font-display text-4xl font-extrabold italic leading-none text-chalk sm:text-7xl"
          >
            VS
          </div>
          <Fighter
            key={locked ? "locked" : "rolling"}
            player={shown}
            keeper={cpuGk}
            kit={locked ? kits.cpu : shown.home}
            gkKit={kits.cpuGk}
            tag={online ? "Il tuo amico" : "Avversario"}
            rival
            rolling={!locked}
          />
        </div>

        <p className="sr-only" aria-live="polite">
          {locked ? `Il tuo avversario è ${cpu.name}.` : ""}
        </p>

        {online ? (
          <p className="mt-7 text-center font-display text-3xl [@media(max-height:480px)]:mt-3 font-extrabold uppercase text-sun" aria-live="polite">
            Si parte tra {Math.max(1, count)}
          </p>
        ) : (
          <div className="mt-6 flex flex-col items-center gap-3 sm:mt-8 sm:flex-row sm:justify-center [@media(max-height:480px)]:mt-3">
            <button
              ref={startRef}
              type="button"
              className={cn(btnPrimary, "w-full sm:w-auto sm:min-w-56")}
              disabled={!locked}
              onClick={onStart}
            >
              {locked ? "Calcio d'inizio" : "Sorteggio…"}
            </button>
            <button type="button" className={cn(btnSecondary, "w-full sm:w-auto")} onClick={onBack}>
              Cambia giocatore
            </button>
          </div>
        )}
        <p className="mt-4 flex flex-wrap [@media(max-height:480px)]:mt-2 items-center justify-center gap-x-1.5 text-center text-sm text-chalk/90">
          {online ? "Online" : `Difficoltà ${difficultyLabel(mode).toLowerCase()}`} · 90 secondi · chi vince prende
          <GemIcon className="h-4 w-4" />
          <span className="font-semibold text-chalk">{REWARDS[mode]}</span>
        </p>
      </div>
    </main>
  );
}

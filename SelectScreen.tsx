import { memo, useDeferredValue, useMemo, useState } from "react";
import type { Difficulty } from "../game/engine";
import { creditOf } from "../game/photos";
import { getChar, KEEPERS, PLAYERS } from "../game/players";
import type { KeeperDef, PlayerDef } from "../game/players";
import { costOf, isOwned, REWARDS, tierOf } from "../game/progress";
import type { Progress } from "../game/progress";
import { cn } from "../utils/cn";
import {
  Backdrop,
  btnPrimary,
  btnSecondary,
  DifficultyPicker,
  GemCount,
  GemIcon,
  IconLock,
  IconSearch,
  Logo,
  Photo,
  Portrait,
  StatBar,
  statLine,
  statsOf,
  TIER_BG,
} from "./ui";

type Char = PlayerDef | KeeperDef;

interface Props {
  progress: Progress;
  onPick: (char: Char) => void;
  difficulty: Difficulty;
  onDifficulty: (d: Difficulty) => void;
  onUnlock: (id: string) => void;
  onConfirm: () => void;
  onOnline: () => void;
}

type Group = "player" | "keeper";
type Filter = "tutti" | "miei" | "bloccati" | "leggende";
const FILTERS: Array<{ id: Filter; label: string }> = [
  { id: "tutti", label: "Tutti" },
  { id: "miei", label: "I miei" },
  { id: "bloccati", label: "Da sbloccare" },
  { id: "leggende", label: "Leggende" },
];

const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ø/gi, "o")
    .replace(/ı/g, "i")
    .replace(/ł/gi, "l")
    .toLowerCase();

const ALL: Char[] = [...PLAYERS, ...KEEPERS];
const INDEX = new Map(ALL.map((p) => [p.id, plain(`${p.name} ${p.short} ${p.country} ${p.role}`)]));

const Card = memo(function Card({
  p,
  focused,
  inTeam,
  owned,
  affordable,
  onFocus,
}: {
  p: Char;
  focused: boolean;
  inTeam: boolean;
  owned: boolean;
  affordable: boolean;
  onFocus: (p: Char) => void;
}) {
  const cost = costOf(p);
  return (
    <button
      type="button"
      aria-pressed={focused}
      aria-label={`${p.name}, ${p.role}, valore ${p.ovr}, ${owned ? "sbloccato" : `da sbloccare con ${cost} gemme`}`}
      onClick={() => onFocus(p)}
      className={cn(
        "group relative block w-full overflow-hidden rounded-2xl p-[3px] text-left",
        focused && "outline outline-[3px] outline-offset-2 outline-chalk",
      )}
      style={{ background: TIER_BG[tierOf(p)] }}
    >
      <span className="relative block overflow-hidden rounded-t-[13px]">
        <Photo char={p} className="aspect-[5/6] h-auto w-full transition-transform duration-200 group-hover:scale-105" />
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-night/75 to-transparent" />
        <span className="absolute left-1.5 top-1 font-display text-2xl font-extrabold italic leading-none tabular-nums text-chalk [text-shadow:0_2px_0_rgba(10,19,82,.65)]">
          {p.ovr}
        </span>
        {p.legend && (
          <span aria-hidden="true" className="absolute right-1.5 top-1 text-lg leading-none text-chalk [text-shadow:0_2px_0_rgba(10,19,82,.65)]">
            ★
          </span>
        )}
        {inTeam && (
          <span className="absolute bottom-1.5 right-1.5 rounded-md bg-chalk px-1.5 py-0.5 font-display text-sm font-extrabold uppercase leading-none text-night">
            In campo
          </span>
        )}
        {!owned && (
          <span
            className={cn(
              "absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-display text-base font-extrabold leading-none tabular-nums",
              affordable ? "bg-sun text-night" : "bg-night/85 text-chalk",
            )}
          >
            {affordable ? <GemIcon className="h-4 w-4" /> : <IconLock className="h-3.5 w-3.5" />}
            {cost}
          </span>
        )}
      </span>
      <span className="block rounded-b-[13px] bg-[#101c68] px-2 py-1.5">
        <span className="block truncate font-display text-lg font-extrabold uppercase leading-tight text-chalk">{p.short}</span>
        <span className="block truncate text-xs text-mist">{p.country}</span>
      </span>
    </button>
  );
});

/** Uno dei due posti in squadra: calciatore o portiere. */
function Slot({ char, label, active, onClick }: { char: Char; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label}: ${char.name}. Cambia`}
      className={cn(
        "flex min-w-0 items-center gap-2 overflow-hidden rounded-xl pr-2 text-left transition",
        active ? "bg-line" : "bg-night/60 hover:bg-panel-2",
      )}
    >
      <span className="block h-14 w-12 shrink-0 overflow-hidden rounded-xl" style={{ background: TIER_BG[tierOf(char)] }}>
        <Photo char={char} className="h-full w-full" />
      </span>
      <span className="min-w-0">
        <span className="block text-xs text-mist">{label}</span>
        <span className="block truncate font-display text-lg font-extrabold uppercase leading-none text-chalk">{char.short}</span>
      </span>
    </button>
  );
}

/** Autori e licenze di tutte le foto: l'elenco si crea solo quando lo si apre. */
function PhotoCredits() {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="relative mx-auto max-w-[94rem] px-3 pb-60 text-sm text-chalk sm:px-6 lg:px-10 lg:pb-10"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer py-3 font-semibold">Crediti delle foto</summary>
      <p className="max-w-3xl text-chalk/90">
        Le foto vengono da Wikimedia Commons e sono state ritagliate e rimpicciolite. Ogni foto resta sotto la licenza indicata.
      </p>
      {open && (
        <ul className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2 xl:grid-cols-3">
          {ALL.map((p) => {
            const c = creditOf(p.id);
            return (
              c && (
                <li key={p.id} className="truncate">
                  {p.name}:{" "}
                  <a href={c.page} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                    {c.author}, {c.license}
                  </a>
                </li>
              )
            );
          })}
        </ul>
      )}
    </details>
  );
}

export default function SelectScreen({ progress, onPick, difficulty, onDifficulty, onUnlock, onConfirm, onOnline }: Props) {
  const [group, setGroup] = useState<Group>("player");
  const [filter, setFilter] = useState<Filter>("tutti");
  const [query, setQuery] = useState("");
  const [focusId, setFocusId] = useState(progress.last);
  const [justUnlocked, setJustUnlocked] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);

  const player = getChar(progress.last)!;
  const keeper = getChar(progress.keeper)!;
  const focus = getChar(focusId) ?? player;
  const owned = isOwned(focus, progress);
  const cost = costOf(focus);
  const missing = Math.max(0, cost - progress.gems);
  const ownedCount = useMemo(() => ALL.filter((p) => isOwned(p, progress)).length, [progress]);

  const list = useMemo(() => {
    const q = plain(deferredQuery.trim());
    const source: Char[] = group === "player" ? PLAYERS : KEEPERS;
    return source
      .filter((p) => {
        if (q && !INDEX.get(p.id)!.includes(q)) return false;
        if (filter === "miei") return isOwned(p, progress);
        if (filter === "bloccati") return !isOwned(p, progress);
        if (filter === "leggende") return p.legend;
        return true;
      })
      .sort((a, b) => {
        // prima quelli che puoi usare subito, poi i più forti
        const d = Number(isOwned(b, progress)) - Number(isOwned(a, progress));
        return d || b.ovr - a.ovr || a.short.localeCompare(b.short);
      });
  }, [deferredQuery, filter, group, progress]);

  const credit = creditOf(focus.id);

  const look = (p: Char) => {
    setFocusId(p.id);
    onPick(p);
  };
  const openSlot = (g: Group) => {
    setGroup(g);
    setFocusId(g === "player" ? progress.last : progress.keeper);
  };
  const unlock = () => {
    if (missing > 0) return;
    onUnlock(focus.id);
    setJustUnlocked(focus.id);
  };

  const mainButton = (className: string, short: boolean) =>
    owned ? (
      <button type="button" className={cn(btnPrimary, className)} onClick={onConfirm}>
        Gioca
      </button>
    ) : (
      <button type="button" className={cn(btnPrimary, className)} disabled={missing > 0} onClick={unlock}>
        {missing > 0 ? (short ? `Mancano ${missing}` : `Ti mancano ${missing} gemme`) : "Sblocca"}
        {missing === 0 && (
          <span className="inline-flex items-center gap-1">
            <GemIcon className="h-5 w-5" />
            {cost}
          </span>
        )}
      </button>
    );

  const subtitle =
    justUnlocked === focus.id ? (
      <span className="font-semibold text-sun">Sbloccato! È già in squadra.</span>
    ) : (
      `${focus.country} · ${focus.role}`
    );

  return (
    <main className="relative min-h-dvh">
      <Backdrop />
      <div className="relative mx-auto max-w-[94rem] px-3 pb-6 pt-4 sm:px-6 lg:px-10 lg:pt-7">
        <header className="flex items-center justify-between gap-4">
          <h1>
            <Logo className="text-5xl sm:text-7xl" />
            <span className="sr-only">FT 27, scegli la tua squadra</span>
          </h1>
          <div className="flex flex-col items-end gap-1">
            <GemCount value={progress.gems} />
            <p className="text-right text-xs text-chalk/85 sm:text-sm">
              Sbloccati {ownedCount} su {ALL.length}
            </p>
          </div>
        </header>

        <div className="mt-4 grid gap-8 lg:mt-6 lg:grid-cols-[minmax(0,1fr)_350px] lg:gap-10">
          <section aria-label="Scegli la squadra">
            <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center">
              <div role="tablist" aria-label="Ruolo" className="grid grid-cols-2 gap-1 rounded-xl bg-night/70 p-1 xl:w-72">
                {(["player", "keeper"] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="tab"
                    aria-selected={group === g}
                    onClick={() => openSlot(g)}
                    className={cn(
                      "h-11 rounded-lg px-3 font-display text-xl font-extrabold uppercase tracking-wide transition-colors",
                      group === g ? "bg-sun text-night" : "text-chalk hover:bg-panel-2",
                    )}
                  >
                    {g === "player" ? "Calciatori" : "Portieri"}
                  </button>
                ))}
              </div>
              <div role="group" aria-label="Filtra" className="flex grow gap-1 overflow-x-auto rounded-xl bg-night/70 p-1 xl:grow-0">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={filter === f.id}
                    onClick={() => setFilter(f.id)}
                    className={cn(
                      "h-9 shrink-0 grow rounded-lg px-3 font-display text-base font-bold uppercase tracking-wide transition-colors xl:h-11",
                      filter === f.id ? "bg-chalk text-night" : "text-mist hover:bg-panel-2 hover:text-chalk",
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <label className="relative block xl:ml-auto xl:w-60">
                <span className="sr-only">Cerca per nome o nazionale</span>
                <IconSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mist" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Nome o nazionale"
                  className="h-12 w-full rounded-xl border-2 border-transparent bg-night/70 pl-9 pr-3 text-base text-chalk placeholder:text-mist focus:border-sun focus:outline-none"
                />
              </label>
            </div>

            {list.length > 0 ? (
              <ul className="-mx-1 mt-3 grid grid-cols-3 gap-0.5 sm:grid-cols-[repeat(auto-fill,minmax(146px,1fr))] sm:gap-1">
                {list.map((p) => (
                  <li key={p.id} className="card-cell p-1.5">
                    <Card
                      p={p}
                      focused={p.id === focus.id}
                      inTeam={p.id === progress.last || p.id === progress.keeper}
                      owned={isOwned(p, progress)}
                      affordable={progress.gems >= costOf(p)}
                      onFocus={look}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="mt-4 rounded-2xl bg-night/60 px-6 py-14 text-center">
                <p className="font-display text-2xl font-extrabold uppercase text-chalk">Nessuno trovato</p>
                <button
                  type="button"
                  className={cn(btnSecondary, "mt-4")}
                  onClick={() => {
                    setQuery("");
                    setFilter("tutti");
                  }}
                >
                  Mostra tutti
                </button>
              </div>
            )}
          </section>

          {/* Scheda laterale (desktop) */}
          <aside className="hidden lg:block">
            <div className="sticky top-5 max-h-[calc(100dvh-2.5rem)] overflow-y-auto rounded-3xl bg-panel">
              <div key={focus.id} className="flex gap-4 p-4" style={{ background: TIER_BG[tierOf(focus)] }}>
                <Photo char={focus} className="lock-in h-52 w-[10.8rem] shrink-0 rounded-2xl shadow-[0_6px_0_rgba(10,19,82,.35)]" />
                <div className="flex min-w-0 flex-1 flex-col items-center justify-between text-center">
                  <div>
                    <p className="font-display text-7xl font-extrabold italic leading-[0.85] text-chalk [text-shadow:0_3px_0_rgba(10,19,82,.6)]">
                      {focus.ovr}
                    </p>
                    {focus.legend && (
                      <p className="mt-1 font-display text-lg font-extrabold uppercase leading-none text-chalk [text-shadow:0_2px_0_rgba(10,19,82,.6)]">
                        ★ Leggenda
                      </p>
                    )}
                  </div>
                  {credit && (
                    <div className="w-full rounded-2xl bg-night/35 px-2 pt-1.5">
                      <p className="text-xs font-semibold text-chalk">In campo</p>
                      <Portrait player={focus} className="mx-auto h-[5.5rem] w-auto" />
                    </div>
                  )}
                </div>
              </div>
              <div className="px-5 pt-3">
                <h2 className="font-display text-3xl font-extrabold uppercase italic leading-[0.95] text-chalk">{focus.name}</h2>
                <p className="mt-1 text-sm text-mist" aria-live="polite">
                  {subtitle}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2.5">
                  {statsOf(focus).map(([l, v]) => (
                    <StatBar key={l} label={l} value={v} />
                  ))}
                </div>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-2">
                  <Slot char={player} label="Calciatore" active={group === "player"} onClick={() => openSlot("player")} />
                  <Slot char={keeper} label="Portiere" active={group === "keeper"} onClick={() => openSlot("keeper")} />
                </div>
                <div className="mt-3">
                  <DifficultyPicker value={difficulty} onChange={onDifficulty} />
                </div>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-sm text-mist">
                  Se vinci: <GemIcon className="h-4 w-4" />
                  <span className="font-semibold text-chalk">{REWARDS[difficulty]}</span>
                </p>
                {mainButton("mt-3 w-full", false)}
                <button type="button" className={cn(btnSecondary, "mt-3 w-full")} onClick={onOnline}>
                  Online con un amico
                </button>
                {credit && (
                  <p className="mt-3 text-center text-xs text-mist">
                    Foto{!focus.legend && credit.year && ` ${credit.year}`}:{" "}
                    <a href={credit.page} target="_blank" rel="noreferrer" className="underline decoration-mist/50 underline-offset-2 hover:text-chalk">
                      {credit.author}, {credit.license}
                    </a>
                  </p>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>

      <PhotoCredits />

      {/* Barra fissa (mobile e tablet) */}
      <div className="fixed inset-x-0 bottom-0 z-20 rounded-t-3xl bg-panel px-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_30px_rgba(10,19,82,.55)] lg:hidden">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-baseline justify-between gap-3">
            <p className="min-w-0 truncate font-display text-xl font-extrabold uppercase leading-none text-chalk">
              {focus.name} <span className="text-sun">{focus.ovr}</span>
            </p>
            <p className="shrink-0 text-xs text-mist" aria-live="polite">
              {justUnlocked === focus.id ? <span className="font-semibold text-sun">Sbloccato!</span> : statLine(focus)}
            </p>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <Slot char={player} label="Calciatore" active={group === "player"} onClick={() => openSlot("player")} />
            <Slot char={keeper} label="Portiere" active={group === "keeper"} onClick={() => openSlot("keeper")} />
          </div>
          <div className="mt-2">
            <DifficultyPicker value={difficulty} onChange={onDifficulty} compact />
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button type="button" className={cn(btnSecondary, "px-3")} onClick={onOnline}>
              Online
            </button>
            {mainButton("px-3", true)}
          </div>
        </div>
      </div>
    </main>
  );
}

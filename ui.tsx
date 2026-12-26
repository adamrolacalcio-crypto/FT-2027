import type { Difficulty, MatchMode } from "../game/engine";
import { faceUri } from "../game/face";
import { photoOf } from "../game/photos";
import type { CharDef, KeeperDef, Kit, PlayerDef } from "../game/players";
import { cn } from "../utils/cn";

export const btnPrimary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-sun px-6 font-display text-xl font-extrabold uppercase tracking-wide text-night shadow-[0_4px_0_#c98a00] transition hover:bg-[#ffe15c] active:translate-y-[3px] active:shadow-[0_1px_0_#c98a00] disabled:cursor-not-allowed disabled:bg-panel-2 disabled:text-mist disabled:shadow-none";

export const btnSecondary =
  "inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-panel-2 px-5 font-display text-xl font-extrabold uppercase tracking-wide text-chalk shadow-[0_4px_0_#111f6e] transition hover:bg-line active:translate-y-[3px] active:shadow-[0_1px_0_#111f6e] disabled:cursor-not-allowed disabled:opacity-50";

/** Colori delle carte, dalla gratuita alla fuoriclasse */
export const TIER_BG = [
  "linear-gradient(160deg,#5c8dff,#2746c4)",
  "linear-gradient(160deg,#2fe0b4,#0b8494)",
  "linear-gradient(160deg,#b77bff,#5b2bd0)",
  "linear-gradient(160deg,#ff8a6b,#d3246c)",
  "linear-gradient(160deg,#ffe36a,#f28a1a)",
];

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center font-display font-extrabold italic leading-none tracking-tight text-chalk", className)}>
      FT
      <span className="ml-[0.12em] inline-block -skew-x-12 rounded-[0.14em] bg-sun px-[0.18em] py-[0.05em] text-night">
        <span className="inline-block skew-x-12">27</span>
      </span>
    </span>
  );
}

/** Faccia del calciatore con la maglia addosso. */
export function Portrait({ player, kit, className }: { player: CharDef; kit?: Kit; className?: string }) {
  return (
    <img
      src={faceUri(player.id, player.face, { kit: kit ?? player.home })}
      alt=""
      width={200}
      height={240}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn("block select-none", className)}
    />
  );
}

/** Foto vera del giocatore, per le schermate di scelta. Se manca si usa la caricatura. */
export function Photo({ char, className }: { char: CharDef; className?: string }) {
  const src = photoOf(char.id);
  if (!src) return <Portrait player={char} className={cn("object-contain object-bottom", className)} />;
  return (
    <img
      src={src}
      alt=""
      width={240}
      height={288}
      loading="lazy"
      decoding="async"
      draggable={false}
      className={cn("block select-none object-cover object-[50%_30%]", className)}
    />
  );
}

/** Solo il viso, per il tabellone. */
export function FaceChip({ player, kit, className }: { player: CharDef; kit: Kit; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("block shrink-0 overflow-hidden rounded-xl border-2 border-chalk", className)}
      style={{ background: kit.primary }}
    >
      <img src={faceUri(player.id, player.face, { kit })} alt="" draggable={false} className="h-full w-full object-cover object-[50%_42%]" />
    </span>
  );
}

export function GemIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("shrink-0", className)}>
      <path d="M6.5 3h11L22 9l-10 12L2 9z" fill="#4cc9ff" />
      <path d="M6.5 3L8 9l4-6 4 6 1.5-6z" fill="#b5ebff" />
      <path d="M2 9h6l4 12zM22 9h-6l-4 12z" fill="#1f95d6" />
    </svg>
  );
}

export function GemCount({ value, className }: { value: number; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-lg bg-night/70 px-3 py-1.5 font-display text-2xl font-bold tabular-nums leading-none text-chalk",
        className,
      )}
    >
      <GemIcon className="h-5 w-5" />
      {value}
      <span className="sr-only">gemme</span>
    </span>
  );
}

export function StatBar({ label, value }: { label: string; value: number }) {
  const pct = Math.max(5, Math.min(100, ((value - 25) / 75) * 100));
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-mist">{label}</span>
        <span className="font-display text-lg font-bold leading-none tabular-nums text-chalk">{value}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-night/70">
        <div className="h-full rounded-full bg-sun" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function statsOf(p: PlayerDef | KeeperDef): Array<[string, number]> {
  return p.kind === "keeper"
    ? [["Riflessi", p.rif], ["Salto", p.sal]]
    : [["Velocità", p.vel], ["Tiro", p.tir], ["Controllo", p.dri], ["Difesa", p.dif]];
}

export function statLine(p: PlayerDef | KeeperDef): string {
  return p.kind === "keeper" ? `Riflessi ${p.rif} · Salto ${p.sal}` : `Vel ${p.vel} · Tir ${p.tir} · Con ${p.dri} · Dif ${p.dif}`;
}

const DIFF_OPTIONS: Array<{ id: Difficulty; label: string }> = [
  { id: "facile", label: "Facile" },
  { id: "normale", label: "Normale" },
  { id: "difficile", label: "Difficile" },
];

export function difficultyLabel(d: MatchMode): string {
  return DIFF_OPTIONS.find((o) => o.id === d)?.label ?? d;
}

export function DifficultyPicker({
  value,
  onChange,
  compact,
}: {
  value: Difficulty;
  onChange: (d: Difficulty) => void;
  compact?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Difficoltà avversario" className="grid grid-cols-3 gap-1 rounded-lg bg-night p-1">
      {DIFF_OPTIONS.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.id)}
            className={cn(
              "rounded-md font-display font-bold uppercase tracking-wide transition",
              compact ? "h-9 text-sm" : "h-10 text-base",
              active ? "bg-chalk text-night" : "text-mist hover:bg-panel-2 hover:text-chalk",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Sfondo dei menu: cielo dello stadio al tramonto con i fasci dei riflettori. */
export function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#1b37c9_0%,#3a34cf_34%,#7a37c4_68%,#c2408f_100%)]" />
      <div className="absolute -top-1/4 left-[8%] h-[150%] w-[16%] rotate-[18deg] bg-gradient-to-b from-white/20 to-transparent" />
      <div className="absolute -top-1/4 left-[44%] h-[150%] w-[10%] rotate-[8deg] bg-gradient-to-b from-white/12 to-transparent" />
      <div className="absolute -top-1/4 right-[10%] h-[150%] w-[18%] -rotate-[20deg] bg-gradient-to-b from-white/18 to-transparent" />
    </div>
  );
}

type IconProps = { className?: string };
const iconBase = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export const IconBack = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <path d="M15 6l-6 6 6 6" />
  </svg>
);
export const IconPause = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <path d="M8 5v14M16 5v14" />
  </svg>
);
export const IconPlay = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <path d="M7 5l12 7-12 7z" fill="currentColor" />
  </svg>
);
export const IconSearch = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
);
export const IconLock = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <path d="M7.5 11V8a4.5 4.5 0 019 0v3" />
    <rect x="5" y="11" width="14" height="9" rx="2" fill="currentColor" />
  </svg>
);
export const IconLeft = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <path d="M15.5 5v14L6 12z" fill="currentColor" />
  </svg>
);
export const IconRight = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <path d="M8.5 5v14L18 12z" fill="currentColor" />
  </svg>
);
export const IconSound = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
    <path d="M17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11" />
  </svg>
);
export const IconMuted = ({ className }: IconProps) => (
  <svg {...iconBase} className={className}>
    <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
    <path d="M17 9l5 6M22 9l-5 6" />
  </svg>
);

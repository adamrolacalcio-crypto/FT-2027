import { useCallback, useEffect, useState } from "react";
import type { MatchMode } from "./engine";
import { getChar, hasKeeper, hasPlayer } from "./players";
import type { CharDef } from "./players";

/** Gemme per ogni vittoria. Chi perde non guadagna nulla. */
export const REWARDS: Record<MatchMode, number> = { facile: 20, normale: 40, difficile: 80, online: 60 };

/** Più il giocatore è forte, più gemme servono. Sotto 80 sono tutti gratis. */
export function costOf(p: CharDef): number {
  if (p.ovr < 80) return 0;
  if (p.ovr <= 82) return 40;
  if (p.ovr <= 84) return 80;
  if (p.ovr <= 86) return 120;
  if (p.ovr <= 88) return 180;
  if (p.ovr <= 90) return 260;
  if (p.ovr <= 92) return 380;
  if (p.ovr <= 94) return 550;
  return 750;
}

/** Fascia di colore della carta, da 0 (gratis) a 4 (fuoriclasse). */
export function tierOf(p: CharDef): 0 | 1 | 2 | 3 | 4 {
  if (p.ovr < 80) return 0;
  if (p.ovr <= 84) return 1;
  if (p.ovr <= 88) return 2;
  if (p.ovr <= 92) return 3;
  return 4;
}

/** Squadra di partenza: due giocatori gratuiti */
export const STARTER = { player: "raspadori", keeper: "meret" };

export interface Progress {
  gems: number;
  /** id dei giocatori comprati (quelli gratis non servono) */
  bought: string[];
  wins: number;
  played: number;
  last: string;
  keeper: string;
}

const KEY = "uno-contro-uno:v1";
const EMPTY: Progress = { gems: 0, bought: [], wins: 0, played: 0, last: STARTER.player, keeper: STARTER.keeper };

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

function load(): Progress {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Progress> | null;
    if (!raw) return EMPTY;
    return {
      gems: count(raw.gems),
      bought: Array.isArray(raw.bought) ? raw.bought.filter((id) => typeof id === "string" && (hasPlayer(id) || hasKeeper(id))) : [],
      wins: count(raw.wins),
      played: count(raw.played),
      last: typeof raw.last === "string" && hasPlayer(raw.last) ? raw.last : STARTER.player,
      keeper: typeof raw.keeper === "string" && hasKeeper(raw.keeper) ? raw.keeper : STARTER.keeper,
    };
  } catch {
    return EMPTY; // memoria del browser non disponibile: si gioca senza salvare
  }
}

export function isOwned(p: CharDef, progress: Progress): boolean {
  return costOf(p) === 0 || progress.bought.includes(p.id);
}

export function useProgress() {
  const [progress, setProgress] = useState<Progress>(load);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {
      /* memoria non disponibile */
    }
  }, [progress]);

  const unlock = useCallback((id: string) => {
    setProgress((p) => {
      const char = getChar(id);
      if (!char) return p;
      const cost = costOf(char);
      if (isOwned(char, p) || p.gems < cost) return p;
      const next = { ...p, gems: p.gems - cost, bought: [...p.bought, id] };
      // appena sbloccato entra subito in squadra
      return hasKeeper(id) ? { ...next, keeper: id } : { ...next, last: id };
    });
  }, []);

  const recordMatch = useCallback((won: boolean, mode: MatchMode) => {
    setProgress((p) => ({
      ...p,
      played: p.played + 1,
      wins: p.wins + (won ? 1 : 0),
      gems: p.gems + (won ? REWARDS[mode] : 0),
    }));
  }, []);

  /** Mette in squadra un calciatore o un portiere già sbloccato. */
  const pick = useCallback((char: CharDef) => {
    setProgress((p) => {
      if (!isOwned(char, p)) return p;
      return hasKeeper(char.id) ? { ...p, keeper: char.id } : { ...p, last: char.id };
    });
  }, []);

  return { progress, unlock, recordMatch, pick };
}


/// <reference types="vite/client" />
import credits from "../assets/photo-credits.json";

/**
 * Foto vere dei giocatori, usate solo dove si scelgono: in campo restano le caricature.
 * Vengono da Wikimedia Commons (licenze libere), ritagliate sul viso e incorporate nel gioco.
 */
const files = import.meta.glob<string>("../assets/photos/*.webp", { eager: true, query: "?inline", import: "default" });

const PHOTOS = new Map(Object.entries(files).map(([path, src]) => [path.slice(path.lastIndexOf("/") + 1, -5), src]));

export interface PhotoCredit {
  author: string;
  license: string;
  /** pagina della foto su Wikimedia Commons */
  page: string;
  /** anno dello scatto, se noto */
  year: string;
}

export const photoOf = (id: string): string | undefined => PHOTOS.get(id);

export const creditOf = (id: string): PhotoCredit | undefined => {
  const c = (credits as Record<string, string[]>)[id];
  return c && PHOTOS.has(id) ? { author: c[0], license: c[1], page: c[2], year: c[3] } : undefined;
};

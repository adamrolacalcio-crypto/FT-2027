import Peer from "peerjs";
import type { DataConnection } from "peerjs";
import type { Snap } from "./sync";

/**
 * Partite online senza server di gioco: i due browser si collegano direttamente (WebRTC).
 * Il servizio pubblico di PeerJS serve solo a farli incontrare tramite il codice.
 */

const PREFIX = "ft27-v2-";
/** Da cambiare quando cambia il formato dei messaggi */
const PROTOCOL = 2;
export const CODE_LENGTH = 5;
// senza caratteri che si confondono (0/O, 1/I/L)
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const SILENCE_LIMIT = 12000;
const JOIN_TIMEOUT = 20000;

export type NetMsg =
  | { t: "hello"; v: number; p: string; k: string }
  | { t: "full" }
  /** comandi dell'ospite: movimento, poi salto/tiro/difesa/super come cifre 0-1 */
  | { t: "i"; x: number; b: string }
  | Snap
  | { t: "again" }
  | { t: "ping" }
  | { t: "bye" };

export type Role = "host" | "guest";

export class Link {
  private handlers = new Set<(m: NetMsg) => void>();
  private closeHandlers = new Set<() => void>();
  private lastSeen = Date.now();
  private timer: number;
  closed = false;

  constructor(
    private peer: Peer,
    private conn: DataConnection,
    readonly role: Role,
  ) {
    conn.on("data", (raw) => {
      const m = raw as NetMsg;
      this.lastSeen = Date.now();
      if (m.t === "bye") this.finish();
      else if (m.t !== "ping") for (const h of [...this.handlers]) h(m);
    });
    conn.on("close", () => this.finish());
    conn.on("error", () => this.finish());
    this.timer = window.setInterval(() => {
      this.send({ t: "ping" });
      if (Date.now() - this.lastSeen > SILENCE_LIMIT) this.finish();
    }, 1500);
    window.addEventListener("pagehide", this.close);
  }

  send(m: NetMsg) {
    if (!this.closed && this.conn.open) this.conn.send(m);
  }

  onMessage(fn: (m: NetMsg) => void): () => void {
    this.handlers.add(fn);
    return () => this.handlers.delete(fn);
  }

  onClose(fn: () => void): () => void {
    this.closeHandlers.add(fn);
    return () => this.closeHandlers.delete(fn);
  }

  /** Uscita volontaria: avvisa l'altro e chiude. */
  close = () => {
    if (this.closed) return;
    this.closeHandlers.clear();
    this.send({ t: "bye" });
    this.finish();
  };

  private finish() {
    if (this.closed) return;
    this.closed = true;
    window.clearInterval(this.timer);
    window.removeEventListener("pagehide", this.close);
    this.handlers.clear();
    for (const h of [...this.closeHandlers]) h();
    this.closeHandlers.clear();
    // lascia il tempo di spedire l'ultimo messaggio
    window.setTimeout(() => this.peer.destroy(), 400);
  }
}

export function normalizeCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, CODE_LENGTH);
}

function makeCode(): string {
  const rnd = crypto.getRandomValues(new Uint32Array(CODE_LENGTH));
  return Array.from(rnd, (v) => ALPHABET[v % ALPHABET.length]).join("");
}

function describeError(type: string): string {
  switch (type) {
    case "browser-incompatible":
      return "Questo browser non supporta le partite online. Prova con una versione aggiornata di Chrome, Edge, Firefox o Safari.";
    case "network":
    case "server-error":
    case "socket-error":
    case "socket-closed":
      return "Non riesco a raggiungere il servizio online. Controlla la connessione e riprova.";
    default:
      return "Il collegamento non è riuscito. Riprova tra qualche secondo.";
  }
}

/** Chi scende in campo: calciatore e portiere */
export interface Team {
  player: string;
  keeper: string;
}

interface RoomCallbacks {
  onReady: (link: Link, remote: Team) => void;
  onError: (message: string) => void;
}

/** Scambio dei saluti: ognuno dice con che calciatore e portiere gioca. */
function handshake(peer: Peer, conn: DataConnection, role: Role, team: Team, cb: RoomCallbacks, onDone: () => void) {
  let done = false;
  const first = (raw: unknown) => {
    const m = raw as NetMsg;
    if (done) return;
    if (m.t === "full") {
      done = true;
      cb.onError("Questa partita è già iniziata con un altro giocatore. Fatti dare un codice nuovo.");
      peer.destroy();
      return;
    }
    if (m.t !== "hello") return;
    done = true;
    conn.off("data", first);
    if (m.v !== PROTOCOL) {
      cb.onError("Tu e il tuo amico avete versioni diverse del gioco. Ricaricate entrambi la pagina e riprovate.");
      peer.destroy();
      return;
    }
    onDone();
    cb.onReady(new Link(peer, conn, role), { player: m.p, keeper: m.k });
  };
  conn.on("data", first);
  const hello = () => conn.send({ t: "hello", v: PROTOCOL, p: team.player, k: team.keeper } satisfies NetMsg);
  if (conn.open) hello();
  else conn.on("open", hello);
}

/** Apre una stanza e aspetta l'amico. Ritorna la funzione per annullare. */
export function hostRoom(team: Team, cb: RoomCallbacks & { onCode: (code: string) => void }): () => void {
  let cancelled = false;
  let linked = false;
  let guest: DataConnection | null = null;
  let tries = 0;
  let peer: Peer;

  const open = () => {
    const code = makeCode();
    const p = new Peer(PREFIX + code, { debug: 0 });
    peer = p;
    p.on("open", () => {
      if (!cancelled) cb.onCode(code);
    });
    p.on("connection", (conn) => {
      if (guest) {
        conn.on("open", () => {
          conn.send({ t: "full" } satisfies NetMsg);
          window.setTimeout(() => conn.close(), 400);
        });
        return;
      }
      guest = conn;
      // se l'amico sparisce prima di iniziare, la stanza torna libera
      conn.on("close", () => {
        if (!linked && guest === conn) guest = null;
      });
      handshake(p, conn, "host", team, cb, () => {
        linked = true;
      });
    });
    p.on("disconnected", () => {
      if (!cancelled && !linked && !p.destroyed) p.reconnect();
    });
    p.on("error", (e) => {
      if (cancelled || linked) return;
      if (e.type === "unavailable-id" && tries++ < 5) {
        p.destroy();
        open();
        return;
      }
      cb.onError(describeError(e.type));
      p.destroy();
    });
  };
  open();

  return () => {
    cancelled = true;
    if (!linked) peer.destroy();
  };
}

/** Entra nella stanza di un amico con il suo codice. */
export function joinRoom(code: string, team: Team, cb: RoomCallbacks): () => void {
  let over = false;
  let linked = false;
  const peer = new Peer({ debug: 0 });
  const fail = (message: string) => {
    if (over || linked) return;
    over = true;
    window.clearTimeout(timer);
    cb.onError(message);
    peer.destroy();
  };
  const timer = window.setTimeout(
    () =>
      fail(
        "Non riesco a collegarmi direttamente al tuo amico. Succede con alcune reti aziendali o mobili: provate entrambi con un Wi-Fi diverso.",
      ),
    JOIN_TIMEOUT,
  );
  peer.on("open", () => {
    if (over) return;
    const conn = peer.connect(PREFIX + code, { reliable: true, serialization: "json" });
    handshake(peer, conn, "guest", team, { onReady: cb.onReady, onError: fail }, () => {
      linked = true;
      window.clearTimeout(timer);
    });
  });
  peer.on("error", (e) => {
    fail(
      e.type === "peer-unavailable"
        ? `Nessuna partita con il codice ${code}. Controlla di averlo scritto bene e che il tuo amico sia ancora in attesa.`
        : describeError(e.type),
    );
  });
  return () => {
    over = true;
    window.clearTimeout(timer);
    if (!linked) peer.destroy();
  };
}

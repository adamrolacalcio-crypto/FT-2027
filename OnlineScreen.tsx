import { useCallback, useEffect, useRef, useState } from "react";
import { CODE_LENGTH, hostRoom, joinRoom, normalizeCode } from "../game/net";
import type { Link, Team } from "../game/net";
import type { KeeperDef, PlayerDef } from "../game/players";
import { REWARDS, tierOf } from "../game/progress";
import { cn } from "../utils/cn";
import { btnPrimary, btnSecondary, Backdrop, GemIcon, Portrait, TIER_BG } from "./ui";

interface Props {
  me: PlayerDef;
  keeper: KeeperDef;
  /** messaggio da una partita interrotta */
  notice: string | null;
  onReady: (link: Link, remote: Team) => void;
  onBack: () => void;
}

type Stage = "menu" | "creating" | "waiting" | "joining";

export default function OnlineScreen({ me, keeper, notice, onReady, onBack }: Props) {
  const [stage, setStage] = useState<Stage>("menu");
  const [code, setCode] = useState("");
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(notice);
  const [copied, setCopied] = useState(false);
  const cancelRef = useRef<(() => void) | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const stop = useCallback(() => {
    cancelRef.current?.();
    cancelRef.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const fail = (message: string) => {
    cancelRef.current = null;
    setError(message);
    setStage("menu");
  };

  const create = () => {
    stop();
    setError(null);
    setCopied(false);
    setStage("creating");
    cancelRef.current = hostRoom({ player: me.id, keeper: keeper.id }, {
      onCode: (c) => {
        setCode(c);
        setStage("waiting");
      },
      onReady,
      onError: fail,
    });
  };

  const join = (e: React.FormEvent) => {
    e.preventDefault();
    if (input.length < CODE_LENGTH) {
      setError(`Il codice ha ${CODE_LENGTH} caratteri.`);
      inputRef.current?.focus();
      return;
    }
    stop();
    setError(null);
    setStage("joining");
    cancelRef.current = joinRoom(input, { player: me.id, keeper: keeper.id }, { onReady, onError: fail });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      setCopied(false);
      setError("Non riesco a copiare da solo: scrivi il codice al tuo amico.");
    }
  };

  const cancel = () => {
    stop();
    setStage("menu");
  };

  const waiting = stage === "creating" || stage === "waiting";

  return (
    <main className="relative flex min-h-dvh flex-col">
      <Backdrop />
      <div className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-8 sm:px-6">
        <div className="flex items-end gap-4">
          <div className="flex shrink-0 gap-2">
            {[me, keeper].map((c) => (
              <span
                key={c.id}
                className="block h-28 w-[5.5rem] overflow-hidden rounded-2xl sm:h-36 sm:w-28"
                style={{ background: TIER_BG[tierOf(c)] }}
              >
                <Portrait player={c} className="h-full w-full object-contain object-bottom" />
              </span>
            ))}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-4xl font-extrabold uppercase italic leading-[0.92] text-chalk sm:text-6xl">
              Sfida un amico
            </h1>
            <p className="mt-2 text-sm text-chalk/90 sm:text-base">
              In campo {me.short}, in porta {keeper.short}.
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-chalk/90 sm:text-base">
              Chi vince prende <GemIcon className="h-4 w-4" />
              <span className="font-semibold text-chalk">{REWARDS.online}</span>
            </p>
          </div>
        </div>

        <div aria-live="assertive">
          {error && <p className="mt-5 rounded-lg border border-coral bg-night/80 px-4 py-3 text-[15px] text-chalk">{error}</p>}
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <section
            className={cn("rounded-3xl bg-panel p-5 sm:p-6", waiting && "outline outline-[3px] outline-sun", stage === "joining" && "opacity-50")}
          >
            <h2 className="font-display text-2xl font-extrabold uppercase text-chalk">Crea la partita</h2>
            {waiting ? (
              <>
                <p className="mt-1 text-[15px] text-mist">Manda questo codice al tuo amico, poi torna qui: si parte solo con questa schermata aperta.</p>
                <p
                  aria-label={stage === "waiting" ? `Codice: ${code.split("").join(" ")}` : "Creo il codice"}
                  className="mt-4 rounded-xl bg-night py-4 text-center font-display text-6xl font-extrabold leading-none tracking-[0.16em] text-sun [text-indent:0.16em] select-all"
                >
                  {stage === "waiting" ? code : "·····"}
                </p>
                <p className="mt-3 text-center text-[15px] text-chalk" aria-live="polite">
                  {stage === "waiting" ? "In attesa del tuo amico…" : "Creo il codice…"}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <button type="button" className={cn(btnPrimary, "px-3")} disabled={stage !== "waiting"} onClick={copy}>
                    {copied ? "Copiato" : "Copia codice"}
                  </button>
                  <button type="button" className={cn(btnSecondary, "px-3")} onClick={cancel}>
                    Annulla
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="mt-1 text-[15px] text-mist">Ricevi un codice da mandare al tuo amico. Appena lo inserisce si parte.</p>
                <button type="button" className={cn(btnPrimary, "mt-5 w-full")} disabled={stage === "joining"} onClick={create}>
                  Genera codice
                </button>
              </>
            )}
          </section>

          <form
            onSubmit={join}
            className={cn("rounded-3xl bg-panel p-5 sm:p-6", waiting && "opacity-50")}
          >
            <h2 className="font-display text-2xl font-extrabold uppercase text-chalk">Entra con un codice</h2>
            <label htmlFor="codice" className="mt-1 block text-[15px] text-mist">
              Scrivi il codice che ti ha mandato il tuo amico.
            </label>
            <input
              id="codice"
              ref={inputRef}
              value={input}
              onChange={(e) => {
                setInput(normalizeCode(e.target.value));
                setError(null);
              }}
              disabled={waiting || stage === "joining"}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="ABC23"
              className="mt-4 h-[4.75rem] w-full rounded-xl border-2 border-line bg-night text-center font-display text-5xl font-extrabold uppercase tracking-[0.16em] text-chalk [text-indent:0.16em] placeholder:text-line focus:border-sun focus:outline-none"
            />
            {stage === "joining" ? (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <p className="flex items-center text-[15px] text-chalk" aria-live="polite">
                  Mi collego…
                </p>
                <button type="button" className={cn(btnSecondary, "px-3")} onClick={cancel}>
                  Annulla
                </button>
              </div>
            ) : (
              <button type="submit" className={cn(btnPrimary, "mt-4 w-full")} disabled={waiting || input.length === 0}>
                Entra
              </button>
            )}
          </form>
        </div>

        <div className="mt-6 text-center">
          <button type="button" className={btnSecondary} onClick={onBack}>
            Torna ai giocatori
          </button>
        </div>
      </div>
    </main>
  );
}

import { useCallback, useEffect, useMemo, useState } from "react";
import GameScreen from "./components/GameScreen";
import OnlineScreen from "./components/OnlineScreen";
import SelectScreen from "./components/SelectScreen";
import VersusScreen from "./components/VersusScreen";
import { initAudio } from "./game/audio";
import type { Difficulty } from "./game/engine";
import type { Link, Team } from "./game/net";
import { getKeeper, getPlayer, pickKeeper, pickKits, pickOpponent } from "./game/players";
import { useProgress } from "./game/progress";

type Screen = "select" | "online" | "versus" | "game";

export default function App() {
  const { progress, unlock, recordMatch, pick } = useProgress();
  const [screen, setScreen] = useState<Screen>("select");
  const [foe, setFoe] = useState<Team | null>(null);
  const [difficulty, setDifficulty] = useState<Difficulty>("normale");
  const [matchKey, setMatchKey] = useState(0);
  const [drawKey, setDrawKey] = useState(0);

  // partita online in corso
  const [link, setLink] = useState<Link | null>(null);
  const [peerGone, setPeerGone] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [mine, setMine] = useState(false);
  const [theirs, setTheirs] = useState(false);

  const me = getPlayer(progress.last);
  const meGk = getKeeper(progress.keeper);
  const rival = foe ? getPlayer(foe.player) : null;
  const rivalGk = foe ? getKeeper(foe.keeper) : null;
  const mode = link ? "online" : difficulty;

  // Le maglie le decide chi ospita, così i due schermi mostrano gli stessi colori
  const kits = useMemo(() => {
    if (!rival || !rivalGk) return null;
    if (link?.role === "guest") {
      const k = pickKits(rival, me, rivalGk, meGk);
      return { me: k.cpu, cpu: k.me, meGk: k.cpuGk, cpuGk: k.meGk };
    }
    return pickKits(me, rival, meGk, rivalGk);
  }, [me, meGk, rival, rivalGk, link]);

  const drawOpponent = (avoid?: string) => {
    const player = pickOpponent(me.id, avoid);
    setFoe({ player, keeper: pickKeeper(player, meGk.id) });
    setDrawKey((k) => k + 1);
    setScreen("versus");
  };

  const leaveOnline = useCallback(() => {
    setLink((l) => {
      l?.close();
      return null;
    });
    setPeerGone(false);
    setMine(false);
    setTheirs(false);
  }, []);

  const onlineReady = (l: Link, remote: Team) => {
    setLink(l);
    setPeerGone(false);
    setMine(false);
    setTheirs(false);
    setNotice(null);
    setFoe(remote);
    // i due browser contano le partite dallo stesso numero
    setMatchKey(1);
    setDrawKey((k) => k + 1);
    setScreen("versus");
  };

  useEffect(() => {
    if (!link) return;
    const offMessage = link.onMessage((m) => {
      if (m.t === "again") setTheirs(true);
    });
    const offClose = link.onClose(() => setPeerGone(true));
    if (link.closed) setPeerGone(true);
    return () => {
      offMessage();
      offClose();
    };
  }, [link]);

  // amico sparito prima del fischio d'inizio
  useEffect(() => {
    if (peerGone && screen === "versus") {
      leaveOnline();
      setNotice("Il tuo amico si è scollegato prima dell'inizio.");
      setScreen("online");
    }
  }, [peerGone, screen, leaveOnline]);

  // rivincita: si riparte quando la vogliono entrambi
  useEffect(() => {
    if (!mine || !theirs) return;
    setMine(false);
    setTheirs(false);
    setMatchKey((k) => k + 1);
  }, [mine, theirs]);

  if (screen === "online") {
    return (
      <OnlineScreen
        me={me}
        keeper={meGk}
        notice={notice}
        onReady={onlineReady}
        onBack={() => {
          setNotice(null);
          setScreen("select");
        }}
      />
    );
  }

  if (screen === "versus" && rival && rivalGk && kits) {
    return (
      <VersusScreen
        key={drawKey}
        me={me}
        cpu={rival}
        meGk={meGk}
        cpuGk={rivalGk}
        kits={kits}
        mode={mode}
        onStart={() => {
          initAudio();
          if (!link) setMatchKey((k) => k + 1);
          setScreen("game");
        }}
        onBack={() => setScreen("select")}
      />
    );
  }

  if (screen === "game" && rival && rivalGk && kits) {
    return (
      <GameScreen
        key={matchKey}
        me={me}
        cpu={rival}
        meGk={meGk}
        cpuGk={rivalGk}
        kits={kits}
        mode={mode}
        gems={progress.gems}
        link={link}
        match={matchKey}
        peerGone={peerGone}
        rematch={{ mine, theirs }}
        onResult={(won) => recordMatch(won, mode)}
        onRematch={() => {
          if (link) {
            link.send({ t: "again" });
            setMine(true);
          } else {
            setMatchKey((k) => k + 1);
          }
        }}
        onNewOpponent={() => drawOpponent(rival.id)}
        onExit={() => {
          leaveOnline();
          setScreen("select");
        }}
      />
    );
  }

  return (
    <SelectScreen
      onPick={pick}
      difficulty={difficulty}
      onDifficulty={setDifficulty}
      progress={progress}
      onUnlock={unlock}
      onConfirm={() => {
        initAudio();
        drawOpponent();
      }}
      onOnline={() => {
        initAudio();
        setNotice(null);
        setScreen("online");
      }}
    />
  );
}

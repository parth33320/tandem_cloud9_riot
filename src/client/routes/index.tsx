import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Cinematic } from "@/components/Cinematic";
import { SettingsSheet } from "@/components/SettingsSheet";
import { KitButton, KitDefs, KitSwitch, Sheet } from "@/components/kit/controls";
import { Icon } from "@/components/kit/icons";
import { MenuArt } from "@/components/home/MenuArt";
import { LINES, speak } from "@/lib/host";
import { warmUpOnDeviceModel } from "@/lib/ai";
import { DIRECTIONS, useSettings } from "@/lib/settings";
import { createRoom, findRoom, hasServer } from "@/lib/room";
import { useAuth } from "@/lib/auth";
import { getDaily, openDaily, type DailyInfo } from "@/lib/daily";
import table from "@/assets/table-felt.svg";
import { Countdown, Flame, Marks } from "@/components/DailyBits";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tandem — Chinese × Japanese False Friends" },
      { name: "description", content: "Same characters, different meanings. Spot the trap daily or live with friends." },
      { property: "og:title", content: "Tandem — Chinese × Japanese False Friends" },
      { property: "og:description", content: "A minimalist card game about Chinese and Japanese false friends." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const CONNECTION_ERROR = "Couldn't connect right now. Please try again.";
type Pick = "daily" | "friends" | "archive";

/** Main menu. Same layout in both themes: title top left, ribbons on the left, a doorway on the right. */
function Index() {
  const { s, set } = useSettings();
  const { me } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [pick, setPick] = useState<Pick>("daily");
  const [busy, setBusy] = useState<"" | "create" | "join" | "daily">("");
  const [daily, setDaily] = useState<DailyInfo | null>(null);
  const [error, setError] = useState("");
  const [horrorMode, setHorrorMode] = useState(false);
  const [stats, setStats] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => { void getDaily().then(setDaily).catch(() => {}); }, [me?.id]);
  useEffect(() => { if (me && !name) setName(me.username.slice(0, 24)); }, [me?.id]);
  useEffect(() => { if (!s.forceCloud) warmUpOnDeviceModel(); }, [s.forceCloud]);

  const ready = name.trim().length >= 2;
  const currentDir = DIRECTIONS.find((d) => d.id === s.dir);
  const enter = (roomCode: string) => {
    set({ name: name.trim() });
    speak(LINES[s.lang].welcome(name.trim()), s.lang, s.voice, s.muted);
    void nav({ to: "/room/$code", params: { code: roomCode.toUpperCase() } });
  };
  const create = async () => {
    if (!ready) { setError("Enter a short name (2+ letters) to start a room."); return; }
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("create"); setError("");
    try {
      const c = await createRoom({ horrorMode });
      toast.success(`Room ${c} is ready`);
      enter(c);
    } catch { setError(CONNECTION_ERROR); setBusy(""); }
  };
  const playDaily = async () => {
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("daily"); setError("");
    const who = name.trim().length >= 2 ? name.trim() : "Guest";
    try {
      set({ name: who });
      const c = await openDaily(who, s.dir, undefined, horrorMode);
      void nav({ to: "/room/$code", params: { code: c } });
    } catch { setError(CONNECTION_ERROR); setBusy(""); }
  };
  const join = async () => {
    const c = code.trim().toUpperCase();
    if (!ready) { setError("Enter a short name (2+ letters) to join a room."); return; }
    if (c.length < 3) { setError("Type the room code first."); return; }
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("join"); setError("");
    try {
      const r = await findRoom(c);
      if (r.exists) enter(c);
      else { setError(`No room found for ${c}.`); setBusy(""); }
    } catch { setError(CONNECTION_ERROR); setBusy(""); }
  };
  const play = () => {
    if (busy) return;
    if (pick === "daily") void playDaily();
    else if (pick === "friends") void (code.trim().length >= 3 ? join() : create());
    else void nav({ to: "/daily" });
  };
  const waiting = busy !== "";
  const offline = !hasServer;
  const menu: { id: Pick; label: string }[] = [
    { id: "daily", label: "Daily" },
    { id: "friends", label: "Friends" },
    { id: "archive", label: "Past days" },
  ];

  return (
    <main data-skin={horrorMode ? "horror" : "parlor"} className="home" data-testid="home">
      <KitDefs />
      {!horrorMode && <Cinematic />}
      <img src={table} alt="" className="home-bg" />
      <div className="home-shade" />

      <header className="home-top">
        <h1 className="home-title" data-testid="home-title">Tandem</h1>
        <nav className="home-tools" aria-label="Main">
          <KitButton icon="category" name="Words" size={44} onClick={() => void nav({ to: "/words" })} />
          <KitButton icon="crown" name="Ranks" size={44} onClick={() => void nav({ to: "/leaderboard" })} />
          <KitButton icon="list" name="Rules" size={44} onClick={() => void nav({ to: "/how-to-play" })} />
          {me && <KitButton icon="teamup" name="My words" size={44} onClick={() => void nav({ to: "/me" })} />}
          <KitButton icon="settings" name="Settings" size={44} onClick={() => setSettingsOpen(true)} />
          <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} hideTrigger />
        </nav>
      </header>

      <section className="home-stage">
        <ul className="home-menu" aria-label="Menu">
          {menu.map((m) => {
            const on = pick === m.id;
            return (
              <li key={m.id} className={`home-row ${on ? "is-on" : ""}`}>
                <div className="home-ribbon">
                  <KitButton variant="tag" name={m.label} testId={`menu-${m.id}`} on={on} onClick={() => { setPick(m.id); setError(""); }}>{m.label}</KitButton>
                </div>
                {on && (
                  <div className="home-play">
                    <KitButton variant="seal" name="Play" testId="home-play" waiting={waiting} onClick={play}>PLAY</KitButton>
                  </div>
                )}
              </li>
            );
          })}
          <li className="home-horror">
            <span className="home-switch">
              <KitSwitch on={horrorMode} onChange={setHorrorMode} name="Horror mode" />
              <span>Horror</span>
            </span>
          </li>
        </ul>
        <div className="home-door"><MenuArt horror={horrorMode} /></div>
      </section>

      <section className="home-panel kit-panel" aria-live="polite" data-testid="home-panel">
        {pick === "daily" && (
          <>
            <div className="home-line">
              <b>Daily{daily ? ` ${daily.day}` : ""}</b>
              <span className="tbl-small">{daily ? `${daily.cards} cards${daily.plays > 0 ? ` · ${daily.plays} played` : ""}` : "5 cards"}</span>
              {daily && <span className="tbl-small">Next in <Countdown ms={daily.nextInMs} /></span>}
              {daily && (daily.me || daily.top.length > 0) && <KitButton icon="list" name="Stats" size={44} onClick={() => setStats(true)} />}
            </div>
            <div className="home-dirs" role="group" aria-label="Language you already know">
              {DIRECTIONS.map((d) => (
                <KitButton key={d.id} variant="plank" name={d.label} on={s.dir === d.id} onClick={() => set({ dir: d.id })}>{d.label}</KitButton>
              ))}
            </div>
            <p className="tbl-small">{currentDir?.hint}</p>
            {daily?.me?.result && (
              <div className="home-line">
                <span><b>{daily.me.result.correct}/{daily.me.result.total}</b> · <b>{daily.me.result.score}</b> pts</span>
                {daily.me.streak > 0 && <Flame n={daily.me.streak} />}
                <Marks marks={daily.me.result.marks} size="sm" animate={false} />
              </div>
            )}
          </>
        )}
        {pick === "friends" && (
          <>
            <input
              value={name}
              onChange={(e) => { setName(e.target.value); if (error) setError(""); if (!s.forceCloud && e.target.value.trim().length >= 2) warmUpOnDeviceModel(); }}
              maxLength={24} placeholder="Your name" autoComplete="nickname" aria-label="Your name" disabled={waiting} className="home-input"
            />
            <form className="home-join" onSubmit={(e) => { e.preventDefault(); void join(); }}>
              <input
                value={code} onChange={(e) => { setCode(e.target.value.replace(/\s/g, "")); if (error) setError(""); }}
                placeholder="Room code" maxLength={8} disabled={waiting} aria-label="Room code" className="home-input home-code"
              />
              <KitButton variant="plank" name="Join" waiting={busy === "join"} disabled={offline} reason="No server" onClick={() => void join()}>Join</KitButton>
            </form>
            <div className="home-join">
              <KitButton variant="plank" icon="spin" name="Create room" waiting={busy === "create"} disabled={offline} reason="No server" onClick={() => void create()}>Create room</KitButton>
            </div>
          </>
        )}
        {pick === "archive" && (
          <p className="tbl-small">Play any earlier Daily again. Replays do not count for the streak.</p>
        )}
        {error && <p className="home-error" role="alert"><Icon name="close" size={14} /> {error}</p>}
      </section>

      <Sheet open={stats} onClose={() => setStats(false)} title="Daily stats">
        {daily?.me && (
          <div className="home-stats">
            <span><Flame n={daily.me.streak} label={false} /><small>Streak</small></span>
            <span><b>{daily.me.best}</b><small>Best</small></span>
            <span><b>{daily.me.rank ? `#${daily.me.rank}` : "–"}</b><small>Rank</small></span>
          </div>
        )}
        {daily && daily.top.length > 0 && (
          <ol className="tbl-stand">
            {daily.top.slice(0, 3).map((r) => (
              <li key={r.id} className={`tbl-stand-row ${r.id === me?.id ? "is-me" : ""}`}>
                <span className="tbl-chip-rank">{r.rank}</span><span className="tbl-stand-name">{r.username}</span><b>{r.score}</b>
              </li>
            ))}
          </ol>
        )}
      </Sheet>
    </main>
  );
}

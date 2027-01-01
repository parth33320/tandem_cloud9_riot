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
  // The Horror switch is kept with the settings, so coming back to the menu keeps it on.
  const horrorMode = s.horrorMode;
  const setHorrorMode = (v: boolean) => set({ horrorMode: v });
  useEffect(() => {
    document.documentElement.dataset.skin = horrorMode ? "horror" : "parlor";
  }, [horrorMode]);
  const [stats, setStats] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => { void getDaily().then(setDaily).catch(() => {}); }, [me?.id]);
  useEffect(() => { if (me && !name) setName(me.username.slice(0, 24)); }, [me?.id]);
  // The saved name fills the box (settings load after the first paint).
  useEffect(() => { if (!name && s.name && s.name !== "Guest") setName(s.name); }, [s.name]);
  useEffect(() => { if (!s.forceCloud) warmUpOnDeviceModel(); }, [s.forceCloud]);

  const currentDir = DIRECTIONS.find((d) => d.id === s.dir);
  /** The name to play under: what was typed, else a logged-in username, else Guest. */
  const who = () => (name.trim().length >= 2 ? name.trim() : me ? me.username.slice(0, 24) : "Guest");
  const enter = (roomCode: string) => {
    const n = who();
    // Never overwrite a real saved name with "Guest".
    if (n !== "Guest") set({ name: n });
    speak(LINES[s.lang].welcome(n), s.lang, s.voice, s.muted);
    void nav({ to: "/room/$code", params: { code: roomCode.toUpperCase() } });
  };
  const create = async () => {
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
    const n = who();
    try {
      if (n !== "Guest") set({ name: n });
      const c = await openDaily(n, s.dir, undefined, horrorMode);
      void nav({ to: "/room/$code", params: { code: c } });
    } catch { setError(CONNECTION_ERROR); setBusy(""); }
  };
  const join = async () => {
    const c = code.trim().toUpperCase();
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
  const menu: { id: Pick; label: string; what: string }[] = [
    { id: "daily", label: "Daily", what: "Today's 5 cards, the same for everyone" },
    { id: "friends", label: "Friends", what: "Start a room or join one with a code" },
    { id: "archive", label: "Past days", what: "Replay an earlier Daily (no streak)" },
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
          <div className="home-tools-inner">
            <KitButton icon="category" name="Words" description="Browse the word pool and add words" size={44} onClick={() => void nav({ to: "/words" })} />
            <KitButton icon="crown" name="Ranks" description="Leaderboards and streaks" size={44} onClick={() => void nav({ to: "/leaderboard" })} />
            <KitButton icon="list" name="Rules" description="How to play, in 30 seconds" size={44} onClick={() => void nav({ to: "/how-to-play" })} />
            <KitButton icon="journal" name="Journal" description="Every word you have seen, with its story and how it is written" size={44} onClick={() => void nav({ to: "/journal" })} />
            {me && <KitButton icon="teamup" name="My words" description="The words that tricked you" size={44} onClick={() => void nav({ to: "/me" })} />}
            <KitButton icon="settings" name="Settings" description="Sound, voice, horror and your face" size={44} onClick={() => setSettingsOpen(true)} />
          </div>
          <SettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} hideTrigger />
        </nav>
      </header>

      <section className={`home-stage ${horrorMode ? "has-door" : "is-centered"}`}>
        <ul className="home-menu" aria-label="Menu">
          {menu.map((m) => {
            const on = pick === m.id;
            return (
              <li key={m.id} className={`home-row ${on ? "is-on" : ""}`}>
                <div className="home-ribbon">
                  <KitButton variant="tag" name={m.label} description={m.what} testId={`menu-${m.id}`} on={on} onClick={() => { setPick(m.id); setError(""); }}>{m.label}</KitButton>
                </div>
                {on && m.id !== "friends" && (
                  <div className="home-play">
                    <KitButton variant="seal" name="Play" testId="home-play" waiting={waiting} onClick={play}>PLAY</KitButton>
                  </div>
                )}
              </li>
            );
          })}
          <li className="home-horror">
            <span className="home-switch">
              <KitSwitch on={horrorMode} onChange={setHorrorMode} name="Horror mode" description="Dark rooms, a lantern and something in the walls" />
              <span>Horror</span>
            </span>
          </li>
        </ul>
        {horrorMode && <div className="home-door"><MenuArt /></div>}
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
            {/* 1. a name (optional), 2. the main action: start a room, 3. or join one with a code */}
            <input
              value={name}
              onChange={(e) => { setName(e.target.value); if (error) setError(""); if (!s.forceCloud && e.target.value.trim().length >= 2) warmUpOnDeviceModel(); }}
              maxLength={24} placeholder="Your name (optional)" autoComplete="nickname" aria-label="Your name" disabled={waiting} className="home-input"
            />
            <div className="home-create">
              <KitButton variant="plank" icon="spin" name="Create room" testId="create-room" waiting={busy === "create"} disabled={offline} reason="No server" onClick={() => void create()}>Create room</KitButton>
            </div>
            <p className="home-or" aria-hidden="true"><span>or join with a code</span></p>
            <form className="home-join" onSubmit={(e) => { e.preventDefault(); if (code.trim().length >= 3) void join(); }}>
              <input
                value={code} onChange={(e) => { setCode(e.target.value.replace(/\s/g, "")); if (error) setError(""); }}
                placeholder="Room code" maxLength={8} disabled={waiting} aria-label="Room code" className="home-input home-code"
              />
              <KitButton variant="plank" name="Join" testId="join-room" waiting={busy === "join"} disabled={offline || code.trim().length < 3} reason={offline ? "No server" : "Type the room code first"} onClick={() => void join()}>Join</KitButton>
            </form>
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

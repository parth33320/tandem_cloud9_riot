import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Cinematic } from "@/components/Cinematic";
import { Footer, SiteNav } from "@/components/PageShell";
import { Chip } from "@/components/SettingsSheet";
import { Spinner } from "@/components/Spinner";
import { LINES, speak } from "@/lib/host";
import { warmUpOnDeviceModel } from "@/lib/ai";
import { DIRECTIONS, useSettings } from "@/lib/settings";
import { createRoom, findRoom, hasServer } from "@/lib/room";
import { useAuth } from "@/lib/auth";
import { getDaily, openDaily, untilNext, type DailyInfo } from "@/lib/daily";
import table from "@/assets/table-felt.jpg";
import { Countdown, Flame, Marks } from "@/components/DailyBits";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tandem — Take a Seat at the Word Table" },
      { name: "description", content: "A live party game about Chinese and Japanese words that look the same but don't mean the same." },
      { property: "og:title", content: "Tandem — Take a Seat at the Word Table" },
      { property: "og:description", content: "A cinematic multiplayer card game about Chinese and Japanese false friends." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const WAKING = "Couldn't reach the game server. It may be waking up — try again in a minute.";

function Index() {
  const { s, set } = useSettings();
  const { me, signIn } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"" | "create" | "join" | "daily">("");
  const [daily, setDaily] = useState<DailyInfo | null>(null);
  // The extra daily numbers stay folded away unless you open them (remembered on this device).
  const [showStats, setShowStats] = useState(() => { try { return localStorage.getItem("tandem-show-stats") === "1"; } catch { return false; } });
  const toggleStats = () => setShowStats((v) => { try { localStorage.setItem("tandem-show-stats", v ? "0" : "1"); } catch {} return !v; });
  useEffect(() => { void getDaily().then(setDaily).catch(() => {}); }, [me?.id]);
  const [error, setError] = useState("");
  // Logged-in Redditors start with their Reddit username (they can still change it).
  useEffect(() => { if (me && !name) setName(me.username.slice(0, 24)); }, [me?.id]);

  // Pre-warm Gemini Nano immediately on initial page load so Card 1 is fast
  useEffect(() => {
    if (!s.forceCloud) warmUpOnDeviceModel();
  }, [s.forceCloud]);

  const ready = name.trim().length >= 2;
  const enter = (roomCode: string) => {
    set({ name: name.trim() });
    speak(LINES[s.lang].welcome(name.trim()), s.lang, s.voice, s.muted);
    void nav({ to: "/room/$code", params: { code: roomCode.toUpperCase() } });
  };
  const create = async () => {
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("create"); setError("");
    try { const c = await createRoom(); toast.success(`Room ${c} is ready. Share the code with your friends!`); enter(c); }
    catch { setError(WAKING); setBusy(""); }
  };
  // Today's challenge: same cards for everyone, played straight away (a guest plays as "Guest" if no name is typed).
  const playDaily = async () => {
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("daily"); setError("");
    const who = name.trim().length >= 2 ? name.trim() : "Guest";
    try { set({ name: who }); const c = await openDaily(who, s.dir); void nav({ to: "/room/$code", params: { code: c } }); }
    catch { setError(WAKING); setBusy(""); }
  };
  const join = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const c = code.trim().toUpperCase();
    if (!ready || c.length < 3) return;
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("join"); setError("");
    try {
      const r = await findRoom(c);
      if (r.exists) enter(c);
      else { setError(`There's no room called ${c}. Check the code with your friend.`); setBusy(""); }
    } catch { setError(WAKING); setBusy(""); }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <Cinematic />
      <img src={table} alt="" className="camera-push absolute inset-0 h-full w-full object-cover opacity-40" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
      <SiteNav />
      <main className="relative mx-auto w-full max-w-5xl flex-1 px-6 pb-14 pt-4">
        <motion.header initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1 }} className="text-center">
          <p className="text-xs uppercase tracking-[0.5em] text-muted-foreground">Chinese × Japanese</p>
          <h1 className="gold-text mt-3 text-5xl font-bold sm:text-7xl md:text-8xl">Tandem</h1>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Same characters, different meanings. Take a seat, and see if you can spot the trap.
          </p>
        </motion.header>

        <motion.section initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 1 }}
          className="glass mx-auto mt-10 w-full max-w-xl space-y-6 overflow-hidden rounded-3xl p-5 sm:p-8">
          <fieldset disabled={!!busy} className="space-y-6">
            <Field label="Your name">
              <input value={name} onChange={(e) => {
                setName(e.target.value);
                if (!s.forceCloud && e.target.value.trim().length >= 2) warmUpOnDeviceModel();
              }} maxLength={24} placeholder="e.g. 王小明 (Wang Xiaoming)" autoComplete="nickname"
                className="w-full rounded-lg border border-input bg-background/60 px-4 py-3 text-lg outline-none focus:ring-2 focus:ring-ring" />
            </Field>
            <Field label="I already know…">
              <div className="grid gap-2">
                {DIRECTIONS.map((d) => <Chip key={d.id} active={s.dir === d.id} onClick={() => set({ dir: d.id })}>{d.label}</Chip>)}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{DIRECTIONS.find((d) => d.id === s.dir)?.hint}</p>
            </Field>
          </fieldset>

          <div className="space-y-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-center">
            <div className="flex items-center justify-between gap-2 text-left">
              <span className="whitespace-nowrap text-xs uppercase tracking-[0.15em] text-primary sm:tracking-[0.25em]">📅 Tandem Daily{daily ? ` #${daily.day}` : ""}</span>
              <span className="text-xs text-muted-foreground">{daily ? `${daily.date} · ${daily.plays} played` : "Today"}</span>
            </div>
            {daily?.me?.result ? (
              <p className="text-sm">Done today: <b>{daily.me.result.correct}/{daily.me.result.total}</b> · <b>{daily.me.result.score}</b> pts · <Marks marks={daily.me.result.marks} size="sm" />{daily.me.streak > 0 && <> · <Flame n={daily.me.streak} /></>}</p>
            ) : (
              <p className="text-sm text-muted-foreground">{daily?.cards ?? 5} cards, the same for everyone today. Can you spot the trap?{daily?.me && daily.me.streak > 0 ? " Play to keep your streak alive!" : ""}</p>
            )}
            <button disabled={!!busy || !hasServer} onClick={playDaily}
              className="btn-shine w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground shadow-[0_10px_30px_-12px_var(--primary)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-40">
              {busy === "daily" ? <Spinner label="Dealing today's cards…" /> : daily?.me?.result ? "See today's results" : "▶ Play today's challenge"}
            </button>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="flex gap-3">
                {daily && (daily.me || daily.top.length > 0) && (
                  <button type="button" onClick={toggleStats} aria-expanded={showStats} className="text-primary underline">📊 {showStats ? "Hide stats" : "My stats"}</button>
                )}
                <Link to="/daily" className="text-primary underline">📜 Past challenges</Link>
              </span>
              {daily && <span>Next in <Countdown ms={daily.nextInMs} /></span>}
            </div>
            {showStats && daily && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="space-y-2 overflow-hidden">
              {daily?.me && (
                <div className="grid grid-cols-3 gap-2">
                  <Stat big={<Flame n={daily.me.streak} label={false} />} small="day streak" hot={daily.me.streak > 0} />
                  <Stat big={String(daily.me.best)} small="best streak" />
                  <Stat big={daily.me.rank ? `#${daily.me.rank}` : "–"} small={daily.me.rank ? `of ${daily.plays} today` : "today's rank"} />
                </div>
              )}
              {daily && daily.top.length > 0 && (
                <ol className="space-y-1 text-left text-sm">
                  {daily.top.slice(0, 3).map((r) => (
                    <li key={r.id} className={`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 ${r.id === me?.id ? "bg-primary/20" : "bg-background/30"}`}>
                      <span className="truncate">{["👑", "🥈", "🥉"][r.rank - 1]} u/{r.username}</span>
                      <span className="shrink-0"><span className="mr-2 hidden sm:inline"><Marks marks={r.marks} size="sm" animate={false} /></span><b>{r.score}</b></span>
                    </li>
                  ))}
                </ol>
              )}
              </motion.div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-center text-xs uppercase tracking-[0.25em] text-muted-foreground">Or play live with friends</p>
            <button disabled={!ready || !!busy || !hasServer} onClick={create}
              className="w-full rounded-xl border border-primary py-3.5 text-lg font-bold text-primary transition hover:bg-primary/10 disabled:opacity-40">
              {busy === "create" ? <Spinner label="Setting the table…" /> : "Create a room"}
            </button>
            <form onSubmit={join} className="flex gap-2">
              <input value={code} onChange={(e) => setCode(e.target.value.replace(/\s/g, ""))} placeholder="Friend's room code" maxLength={8} disabled={!!busy} aria-label="Room code"
                className="w-0 min-w-0 flex-1 rounded-xl border border-input bg-background/60 px-4 py-3 uppercase tracking-widest outline-none placeholder:normal-case placeholder:tracking-normal" />
              <button type="submit" disabled={!ready || !!busy || !hasServer || code.trim().length < 3}
                className="shrink-0 rounded-xl border border-primary px-6 font-semibold text-primary disabled:opacity-40">{busy === "join" ? "Joining…" : "Join"}</button>
            </form>
            {!ready && <p className="text-xs text-muted-foreground">Type a name (at least 2 letters) to create or join a live room.</p>}
            {error && <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm">{error}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-4 text-sm text-muted-foreground">
            <Link to="/how-to-play" className="text-primary underline">New here? How to play</Link>
            {me ? <span>Logged in: your scores and trap words are saved.</span>
              : <button onClick={() => signIn("/")} className="underline">Log in to Reddit to save your progress</button>}
          </div>
        </motion.section>
      </main>
      <Footer />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-muted-foreground">{label}</span>
      {children}
    </div>
  );
}

/** One number in the daily box (streak, best, rank). */
function Stat({ big, small, hot = false }: { big: React.ReactNode; small: string; hot?: boolean }) {
  return (
    <div className={`rounded-xl px-2 py-2 ${hot ? "bg-primary/25 ring-1 ring-primary/60" : "bg-background/30"}`}>
      <b className="block text-2xl leading-tight tabular-nums">{big}</b>
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{small}</span>
    </div>
  );
}

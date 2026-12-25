import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Cinematic } from "@/components/Cinematic";
import { Footer, SiteNav } from "@/components/PageShell";
import { Spinner } from "@/components/Spinner";
import { LINES, speak } from "@/lib/host";
import { warmUpOnDeviceModel } from "@/lib/ai";
import { DIRECTIONS, useSettings } from "@/lib/settings";
import { createRoom, findRoom, hasServer } from "@/lib/room";
import { useAuth } from "@/lib/auth";
import { getDaily, openDaily, type DailyInfo } from "@/lib/daily";
import table from "@/assets/table-felt.jpg";
import { Countdown, Flame, Marks } from "@/components/DailyBits";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Tandem — Chinese × Japanese False Friends" },
      {
        name: "description",
        content: "Same characters, different meanings. Spot the trap daily or live with friends.",
      },
      { property: "og:title", content: "Tandem — Chinese × Japanese False Friends" },
      {
        property: "og:description",
        content: "A minimalist card game about Chinese and Japanese false friends.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const CONNECTION_ERROR = "Couldn't connect right now. Please try again.";

function Index() {
  const { s, set } = useSettings();
  const { me } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState<"" | "create" | "join" | "daily">("");
  const [daily, setDaily] = useState<DailyInfo | null>(null);
  const [showStats, setShowStats] = useState(() => {
    try {
      return localStorage.getItem("tandem-show-stats") === "1";
    } catch {
      return false;
    }
  });
  const [error, setError] = useState("");
  const [horrorMode, setHorrorMode] = useState(false);

  useEffect(() => {
    void getDaily().then(setDaily).catch(() => {});
  }, [me?.id]);

  useEffect(() => {
    if (me && !name) setName(me.username.slice(0, 24));
  }, [me?.id]);

  useEffect(() => {
    if (!s.forceCloud) warmUpOnDeviceModel();
  }, [s.forceCloud]);

  const toggleStats = () =>
    setShowStats((v) => {
      try {
        localStorage.setItem("tandem-show-stats", v ? "0" : "1");
      } catch {}
      return !v;
    });

  const ready = name.trim().length >= 2;
  const currentDir = DIRECTIONS.find((d) => d.id === s.dir);

  const enter = (roomCode: string) => {
    set({ name: name.trim() });
    speak(LINES[s.lang].welcome(name.trim()), s.lang, s.voice, s.muted);
    void nav({ to: "/room/$code", params: { code: roomCode.toUpperCase() } });
  };

  const create = async () => {
    if (!ready) {
      setError("Enter a short name (2+ letters) to start a room.");
      return;
    }
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("create");
    setError("");
    try {
      const c = await createRoom({ horrorMode });
      toast.success(`Room ${c} is ready`);
      enter(c);
    } catch {
      setError(CONNECTION_ERROR);
      setBusy("");
    }
  };

  const playDaily = async () => {
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("daily");
    setError("");
    const who = name.trim().length >= 2 ? name.trim() : "Guest";
    try {
      set({ name: who });
      const c = await openDaily(who, s.dir);
      void nav({ to: "/room/$code", params: { code: c } });
    } catch {
      setError(CONNECTION_ERROR);
      setBusy("");
    }
  };

  const join = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const c = code.trim().toUpperCase();
    if (!ready) {
      setError("Enter a short name (2+ letters) to join a room.");
      return;
    }
    if (c.length < 3) return;
    if (!s.forceCloud) warmUpOnDeviceModel();
    setBusy("join");
    setError("");
    try {
      const r = await findRoom(c);
      if (r.exists) enter(c);
      else {
        setError(`No room found for ${c}.`);
        setBusy("");
      }
    } catch {
      setError(CONNECTION_ERROR);
      setBusy("");
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <Cinematic />
      <img
        src={table}
        alt=""
        className="camera-push absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/45 via-background/75 to-background" />
      <SiteNav />

      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 items-center px-5 pb-14 pt-6 sm:px-8">
        <div className="grid w-full items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          {/* Left: instant visual explanation for first-time players */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center lg:text-left"
          >
            <p className="text-sm text-muted-foreground">Chinese × Japanese</p>
            <h1 className="gold-text mt-2 font-display text-6xl font-bold leading-[0.95] [text-wrap:balance] sm:text-7xl lg:text-8xl">
              Tandem
            </h1>
            <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-muted-foreground lg:mx-0">
              Same characters, different meanings. Pick the true meaning before the clock runs out.
            </p>
          </motion.div>

          {/* Right: single focused play panel */}
          <motion.section
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="glass mx-auto w-full max-w-md space-y-6 rounded-2xl p-6 sm:p-8"
          >
            {/* Daily challenge */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="font-display text-3xl font-bold">
                  Daily{daily ? ` #${daily.day}` : ""}
                </h2>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {daily ? `${daily.date} · ${daily.cards} cards` : "5 cards"}
                  {daily && daily.plays > 0 ? ` · ${daily.plays} played` : ""}
                </p>
              </div>

              {/* Compact language selector */}
              <div>
                <div
                  role="group"
                  aria-label="Language you already know"
                  className="grid grid-cols-3 gap-1 rounded-xl bg-background/50 p-1"
                >
                  {DIRECTIONS.map((d) => {
                    const active = s.dir === d.id;
                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => set({ dir: d.id })}
                        className={`whitespace-nowrap rounded-lg px-2 py-2.5 text-sm font-medium transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {currentDir?.hint}
                </p>
              </div>

              {daily?.me?.result && (
                <div className="flex items-center justify-between gap-3 border-t border-border/40 pt-3 text-sm tabular-nums">
                  <span>
                    <b>{daily.me.result.correct}/{daily.me.result.total}</b>
                    <span className="mx-1.5 text-muted-foreground">·</span>
                    <b>{daily.me.result.score}</b> pts
                    {daily.me.streak > 0 && (
                      <>
                        <span className="mx-1.5 text-muted-foreground">·</span>
                        <Flame n={daily.me.streak} />
                      </>
                    )}
                  </span>
                  <Marks marks={daily.me.result.marks} size="sm" animate={false} />
                </div>
              )}

              <button
                type="button"
                disabled={!!busy || !hasServer}
                onClick={playDaily}
                className="btn-shine w-full rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground shadow-[0_10px_28px_-12px_var(--primary)] transition hover:brightness-110 active:scale-[0.99] disabled:opacity-40"
              >
                {busy === "daily" ? (
                  <Spinner label="Dealing…" />
                ) : daily?.me?.result ? (
                  "View results"
                ) : (
                  "Play today"
                )}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-4">
                  <Link to="/daily" className="underline-offset-4 hover:text-foreground hover:underline">
                    Past days
                  </Link>
                  {daily && (daily.me || daily.top.length > 0) && (
                    <button
                      type="button"
                      onClick={toggleStats}
                      aria-expanded={showStats}
                      className="underline-offset-4 hover:text-foreground hover:underline"
                    >
                      {showStats ? "Hide stats" : "Stats"}
                    </button>
                  )}
                </div>
                {daily && (
                  <span className="tabular-nums">
                    Next in <Countdown ms={daily.nextInMs} />
                  </span>
                )}
              </div>

              {showStats && daily && (
                <div className="space-y-3 border-t border-border/40 pt-3">
                  {daily.me && (
                    <div className="grid grid-cols-3 gap-3 text-center tabular-nums">
                      <div>
                        <div className="text-lg font-bold">
                          <Flame n={daily.me.streak} label={false} />
                        </div>
                        <div className="text-xs text-muted-foreground">Streak</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">{daily.me.best}</div>
                        <div className="text-xs text-muted-foreground">Best</div>
                      </div>
                      <div>
                        <div className="text-lg font-bold">
                          {daily.me.rank ? `#${daily.me.rank}` : "–"}
                        </div>
                        <div className="text-xs text-muted-foreground">Rank</div>
                      </div>
                    </div>
                  )}
                  {daily.top.length > 0 && (
                    <ol className="space-y-1.5 text-sm tabular-nums">
                      {daily.top.slice(0, 3).map((r) => (
                        <li
                          key={r.id}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 ${
                            r.id === me?.id ? "bg-primary/15" : "bg-background/30"
                          }`}
                        >
                          <span className="truncate">
                            <span className="mr-2 text-muted-foreground">{r.rank}.</span>
                            {r.username}
                          </span>
                          <span className="font-semibold">{r.score}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              )}
            </div>

            {/* Play live with friends */}
            <div className="space-y-3 border-t border-border/50 pt-6">
              <h2 className="text-sm font-semibold text-foreground">Play with friends</h2>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError("");
                  if (!s.forceCloud && e.target.value.trim().length >= 2) warmUpOnDeviceModel();
                }}
                maxLength={24}
                placeholder="Your name"
                autoComplete="nickname"
                aria-label="Your name"
                disabled={!!busy}
                className="w-full rounded-xl border border-input bg-background/50 px-4 py-2.5 text-sm outline-none transition focus:ring-2 focus:ring-ring"
              />
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-background/35 px-4 py-2.5 text-sm">
                <span className="text-muted-foreground">Horror mode</span>
                <input
                  type="checkbox"
                  checked={horrorMode}
                  onChange={(e) => setHorrorMode(e.target.checked)}
                  disabled={!!busy}
                  aria-label="Horror mode"
                  className="h-4 w-4 accent-primary"
                />
              </label>
              <button
                type="button"
                disabled={!!busy || !hasServer}
                onClick={create}
                className="w-full rounded-xl border border-primary/60 px-6 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-40"
              >
                {busy === "create" ? <Spinner label="Creating…" /> : "Create room"}
              </button>
              <form onSubmit={join} className="flex gap-2">
                <input
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\s/g, ""));
                    if (error) setError("");
                  }}
                  placeholder="Room code"
                  maxLength={8}
                  disabled={!!busy}
                  aria-label="Room code"
                  className="w-0 min-w-0 flex-1 rounded-xl border border-input bg-background/50 px-4 py-2.5 text-sm uppercase tracking-widest outline-none placeholder:normal-case placeholder:tracking-normal focus:ring-2 focus:ring-ring"
                />
                <button
                  type="submit"
                  disabled={!!busy || !hasServer || code.trim().length < 3}
                  className="shrink-0 whitespace-nowrap rounded-xl border border-input px-5 py-2.5 text-sm font-semibold transition hover:bg-secondary disabled:opacity-40"
                >
                  {busy === "join" ? "…" : "Join"}
                </button>
              </form>
              {error && (
                <p role="alert" className="text-xs text-destructive">
                  {error}
                </p>
              )}
            </div>
          </motion.section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

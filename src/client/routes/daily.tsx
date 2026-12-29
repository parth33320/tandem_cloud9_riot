import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Cinematic } from "@/components/Cinematic";
import { Footer, SiteNav } from "@/components/PageShell";
import { Spinner } from "@/components/Spinner";
import { useAuth } from "@/lib/auth";
import { DIRECTIONS, useSettings } from "@/lib/settings";
import { getArchive, getDaily, openDaily, type ArchiveDay, type DailyInfo } from "@/lib/daily";
import { warmUpOnDeviceModel } from "@/lib/ai";
import table from "@/assets/table-felt.svg";
import { Countdown, Flame, Marks } from "@/components/DailyBits";

export const Route = createFileRoute("/daily")({ component: DailyStart });

function DailyStart() {
  const { s, set } = useSettings();
  const { me } = useAuth();
  const nav = useNavigate();
  const [info, setInfo] = useState<DailyInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [past, setPast] = useState<ArchiveDay[]>([]);

  useEffect(() => {
    void getDaily().then(setInfo).catch(() => {});
    void getArchive().then((a) => setPast(a.days)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!s.forceCloud) warmUpOnDeviceModel();
  }, [s.forceCloud]);

  const done = info?.me?.result;
  const name = (me?.username ?? s.name ?? "").slice(0, 24) || "Guest";
  const currentDir = DIRECTIONS.find((d) => d.id === s.dir);

  const play = async (day?: number) => {
    setBusy(true);
    setError("");
    try {
      if (name !== s.name && me) set({ name });
      const code = await openDaily(name, s.dir, day);
      void nav({ to: "/room/$code", params: { code }, replace: true });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <Cinematic />
      <img
        src={table}
        alt=""
        className="tbl-felt camera-push absolute inset-0 h-full w-full object-contain opacity-30"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/45 via-background/80 to-background" />
      <SiteNav />

      <main className="relative z-10 mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pb-16 pt-6">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="glass space-y-6 rounded-2xl p-6 text-center sm:p-8"
        >
          <div>
            <p className="text-xs tabular-nums text-muted-foreground">
              {info ? `${info.date} · ${info.cards} cards` : "Today"}
              {info && info.plays > 0 ? ` · ${info.plays} played` : ""}
            </p>
            <h1 className="gold-text mt-2 font-display text-5xl font-bold">
              Daily{info ? ` #${info.day}` : ""}
            </h1>
          </div>

          {done ? (
            <div className="space-y-4">
              <p className="text-base tabular-nums">
                <b>{done.correct}/{done.total}</b>
                <span className="mx-2 text-muted-foreground">·</span>
                <b>{done.score}</b> pts
              </p>
              <Marks marks={done.marks} size="lg" />
              <button
                type="button"
                onClick={() => void play()}
                disabled={busy}
                className="btn-shine w-full rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
              >
                {busy ? <Spinner label="Opening…" /> : "View results"}
              </button>
              {info && (
                <p className="text-xs tabular-nums text-muted-foreground">
                  Next in <Countdown ms={info.nextInMs} />
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 text-left">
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
                <p className="mt-2 text-center text-xs text-muted-foreground">
                  {currentDir?.hint}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void play()}
                disabled={busy}
                className="btn-shine w-full rounded-xl bg-primary px-6 py-3.5 text-base font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
              >
                {busy ? <Spinner label="Dealing…" /> : "Play today"}
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}

          <div className="flex items-center justify-center gap-4 border-t border-border/40 pt-4 text-xs text-muted-foreground">
            {info?.me && info.me.streak > 0 && <Flame n={info.me.streak} label="streak" />}
            <Link to="/" className="underline-offset-4 hover:text-foreground hover:underline">
              Play with friends
            </Link>
          </div>
        </motion.section>

        <section className="glass rounded-2xl p-6">
          <h2 className="font-display text-2xl font-bold">Past days</h2>
          {past.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Earlier challenges appear here starting tomorrow.
            </p>
          ) : (
            <ul className="mt-3 max-h-64 divide-y divide-border/40 overflow-y-auto pr-1">
              {past.map((d) => (
                <li key={d.day}>
                  <button
                    type="button"
                    onClick={() => void play(d.day)}
                    disabled={busy}
                    className="flex w-full items-center justify-between gap-3 py-2.5 text-left text-sm transition-colors hover:text-primary disabled:opacity-50"
                  >
                    <span className="tabular-nums">
                      <b>#{d.day}</b>
                      <span className="ml-2 text-muted-foreground">{d.date}</span>
                    </span>
                    <span className="shrink-0 text-xs tabular-nums">
                      {d.mine ? (
                        <span className="inline-flex items-center gap-2">
                          <Marks marks={d.mine.marks} size="sm" animate={false} />
                          <b>{d.mine.score}</b>
                        </span>
                      ) : (
                        <span className="text-primary">Play</span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Cinematic } from "@/components/Cinematic";
import { Chip } from "@/components/SettingsSheet";
import { Spinner } from "@/components/Spinner";
import { useAuth } from "@/lib/auth";
import { DIRECTIONS, useSettings } from "@/lib/settings";
import { getArchive, getDaily, openDaily, untilNext, type ArchiveDay, type DailyInfo } from "@/lib/daily";
import { warmUpOnDeviceModel } from "@/lib/ai";
import table from "@/assets/table-felt.jpg";
import { Countdown, Flame, Marks } from "@/components/DailyBits";

export const Route = createFileRoute("/daily")({ component: DailyStart });

/** Today's challenge in two taps: pick how you read, then the cards are dealt. */
function DailyStart() {
  const { s, set } = useSettings();
  const { me, signIn } = useAuth();
  const nav = useNavigate();
  const [info, setInfo] = useState<DailyInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [past, setPast] = useState<ArchiveDay[]>([]);
  useEffect(() => { void getDaily().then(setInfo).catch(() => {}); void getArchive().then((a) => setPast(a.days)).catch(() => {}); }, []);
  useEffect(() => { if (!s.forceCloud) warmUpOnDeviceModel(); }, [s.forceCloud]);

  const done = info?.me?.result;
  const name = (me?.username ?? s.name ?? "").slice(0, 24) || "Guest";
  const play = async (day?: number) => {
    setBusy(true); setError("");
    try {
      if (name !== s.name && me) set({ name });
      const code = await openDaily(name, s.dir, day);
      void nav({ to: "/room/$code", params: { code }, replace: true });
    } catch (e) { setError((e as Error).message); setBusy(false); }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-5 py-10">
      <Cinematic />
      <img src={table} alt="" className="camera-push absolute inset-0 h-full w-full object-cover opacity-40" />
      <div className="absolute inset-0 bg-gradient-to-b from-background/40 via-background/70 to-background" />
      <motion.section initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}
        className="glass relative w-full max-w-md space-y-5 rounded-3xl p-6 text-center sm:p-8">
        <div>
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">{info ? `${info.date}` : "Today"}</p>
          <h1 className="gold-text mt-2 font-display text-5xl font-bold">Tandem Daily{info ? ` #${info.day}` : ""}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{info?.cards ?? 5} cards, the same for everyone today. Spot the false friends.</p>
        </div>

        {done ? (
          <div className="space-y-3">
            <p className="text-lg">You played today: <b>{done.correct}/{done.total}</b> · <b>{done.score}</b> pts</p>
            <Marks marks={done.marks} size="lg" />
            <button onClick={() => void play()} disabled={busy} className="btn-shine w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground shadow-[0_10px_30px_-12px_var(--primary)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50">
              {busy ? <Spinner label="Opening…" /> : "See today's results"}
            </button>
            {info && <p className="text-xs text-muted-foreground">Next challenge in <Countdown ms={info.nextInMs} /></p>}
          </div>
        ) : (
          <>
            <div className="text-left">
              <span className="mb-2 block text-xs uppercase tracking-[0.25em] text-muted-foreground">I already know…</span>
              <div className="grid gap-2">
                {DIRECTIONS.map((d) => <Chip key={d.id} active={s.dir === d.id} onClick={() => set({ dir: d.id })}>{d.label}</Chip>)}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{DIRECTIONS.find((d) => d.id === s.dir)?.hint}</p>
            </div>
            <button onClick={() => void play()} disabled={busy} className="btn-shine w-full rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground shadow-[0_10px_30px_-12px_var(--primary)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50">
              {busy ? <Spinner label="Dealing today's cards…" /> : "▶ Play today's challenge"}
            </button>
          </>
        )}
        {error && <p role="alert" className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm">{error}</p>}

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-border/50 pt-4 text-sm text-muted-foreground">
          {info?.me && info.me.streak > 0 && <span><Flame n={info.me.streak} label="streak" /></span>}
          {info && <span>{info.plays} played today</span>}
          {!me && <button onClick={() => signIn("/daily")} className="underline">Log in to keep a streak</button>}
          <Link to="/" className="text-primary underline">Play live with friends</Link>
        </div>
      </motion.section>

      {(

        <motion.section initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}
          className="glass relative mt-5 w-full max-w-md rounded-3xl p-5 text-left">
          <h2 className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Past challenges</h2>
          <p className="mt-1 text-xs text-muted-foreground">Replay any earlier day. Replays don't change your streak or the leaderboards.</p>
          {past.length === 0 && <p className="mt-3 rounded-lg bg-secondary/50 px-3 py-2 text-sm">Today is the very first Tandem Daily. From tomorrow, earlier days show up here to replay.</p>}
          <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {past.map((d) => (
              <li key={d.day}>
                <button onClick={() => void play(d.day)} disabled={busy}
                  className="flex w-full items-center justify-between gap-3 rounded-lg bg-secondary/50 px-3 py-2 text-sm hover:ring-1 hover:ring-primary disabled:opacity-50">
                  <span><b>#{d.day}</b> <span className="text-muted-foreground">· {d.date}</span></span>
                  <span className="shrink-0 text-xs">{d.mine ? <span className="inline-flex items-center gap-2"><Marks marks={d.mine.marks} size="sm" animate={false} /> <b>{d.mine.score}</b></span> : <span className="text-primary">▶ Play · {d.plays} played</span>}</span>
                </button>
              </li>
            ))}
          </ul>
        </motion.section>
      )}
    </div>
  );
}

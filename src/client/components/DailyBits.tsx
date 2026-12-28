// Small pieces shared by every daily screen (feed card, lobby, start screen, results), so they all look alike
// and follow the colour theme chosen in Settings.
import { useEffect, useState } from "react";
import { Icon } from "@/components/kit/icons";

/** Right and wrong marks (stored as green and red squares) drawn as tiles that pop in one after another. A right mark is a square with a tick, a wrong one a diamond with a cross, so colour is never the only sign. */
export function Marks({ marks, size = "md", animate = true }: { marks: string; size?: "sm" | "md" | "lg"; animate?: boolean }) {
  const list = Array.from(marks).filter((m) => m === "🟩" || m === "🟥");
  if (!list.length) return null;
  const box = size === "lg" ? "h-9 w-9 rounded-lg" : size === "sm" ? "h-3 w-3 rounded-[3px]" : "h-5 w-5 rounded-md";
  const gap = size === "lg" ? "gap-2" : size === "sm" ? "gap-1" : "gap-1.5";
  return (
    <span className={`inline-flex items-center align-middle ${gap}`} role="img" aria-label={list.map((m) => (m === "🟩" ? "right" : "wrong")).join(", ")}>
      {list.map((m, i) => (
        <span key={i} style={animate ? { animationDelay: `${0.15 + i * 0.12}s` } : undefined}
          className={`${box} inline-flex items-center justify-center ${animate ? "mark-pop" : ""} ${m === "🟩" ? "mark-right" : "mark-wrong [clip-path:polygon(50%_0,100%_50%,50%_100%,0_50%)]"}`}>
          {size !== "sm" && <Icon name={m === "🟩" ? "check" : "close"} size={size === "lg" ? 20 : 12} className="text-white" />}
        </span>
      ))}
    </span>
  );
}

/** Streak flame (drawn icon) with a gentle flicker while the streak is alive. */
/** `label`: true → "2 days", "streak" → "2-day streak", false → just the number. */
export function Flame({ n, label = true, className = "" }: { n: number; label?: boolean | "streak"; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <span className={n > 0 ? "flame" : "opacity-40 grayscale"} aria-hidden><Icon name="fire" size={16} /></span>
      {label === "streak" ? <b className="tabular-nums">{n}-day streak</b> : <b className="tabular-nums">{n}</b>}
      {label === true && <span>{n === 1 ? "day" : "days"}</span>}
    </span>
  );
}

/** "4h 12m" that keeps counting down while the page is open. */
export function Countdown({ ms }: { ms: number }) {
  const [end] = useState(() => Date.now() + ms);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(t); }, []);
  const m = Math.max(0, Math.round((end - now) / 60000));
  return <span className="tabular-nums">{m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`}</span>;
}

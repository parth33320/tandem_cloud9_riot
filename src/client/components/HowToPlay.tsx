import { BASE_POINTS, HINT_COST, HINT_LABEL, HINT_ORDER, ITEM_COST, STREAK_MAX, STREAK_STEP } from "@/lib/hints";
import { ROUND_SECONDS, TOTAL_ROUNDS } from "@/lib/room";
import { RELATION_STYLE } from "@/lib/api";

/** Concise, newcomer-friendly rules used on /how-to-play and the in-game Rules dialog. */
export function HowToPlay({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`space-y-8 ${compact ? "text-sm" : "text-base"}`}>
      <section className="space-y-2">
        <h3 className="font-display text-2xl font-bold">1. Pick the right meaning</h3>
        <p className="leading-relaxed text-muted-foreground">
          Each card shows a word written with Chinese and Japanese characters. You have{" "}
          <b className="text-foreground">{ROUND_SECONDS} seconds</b> to pick what it means in the
          language you're guessing.
        </p>
        <p className="text-sm text-muted-foreground">
          Daily has <b className="text-foreground">5 cards</b> · Live games have{" "}
          <b className="text-foreground">{TOTAL_ROUNDS} cards</b>.
        </p>
      </section>

      <section className="space-y-3 border-t border-border/40 pt-6">
        <h3 className="font-display text-2xl font-bold">2. Spot the trap</h3>
        <p className="leading-relaxed text-muted-foreground">
          One wrong answer on a false friend is always the meaning from the other language.
        </p>
        <div className="divide-y divide-border/40 pt-1 text-sm">
          <Example word="娘" kind="False friend" ja="Daughter" zh="Mother" />
          <Example word="勉強" kind="False friend" ja="Study" zh="Reluctant" />
          <Example word="電話" kind="True friend" ja="Telephone" zh="Telephone" />
        </div>
      </section>

      <section className="space-y-3 border-t border-border/40 pt-6">
        <h3 className="font-display text-2xl font-bold">3. Points &amp; clues</h3>
        <p className="leading-relaxed text-muted-foreground">
          Right answers earn <b className="text-foreground">{BASE_POINTS} points</b>. Streaks add{" "}
          <b className="text-foreground">+{STREAK_STEP}</b> up to{" "}
          <b className="text-foreground">+{STREAK_MAX}</b>, and the final card counts{" "}
          <b className="text-foreground">double</b>.
        </p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-1 text-sm text-muted-foreground">
          {HINT_ORDER.map((k) => (
            <span key={k} className="tabular-nums">
              <b className="text-foreground">{HINT_LABEL[k].title}</b> −{HINT_COST[k]}
            </span>
          ))}
        </div>
      </section>

      <section className="space-y-2 border-t border-border/40 pt-6">
        <h3 className="font-display text-2xl font-bold">4. Playing live</h3>
        <p className="leading-relaxed text-muted-foreground">
          Share a room code to play the same cards together. While the clock runs, spend points on
          an <b className="text-foreground">ink bomb</b> (−{ITEM_COST.bomb}) to splash a rival's
          screen or a <b className="text-foreground">shield</b> (−{ITEM_COST.shield}) to block it.
          The last 3 cards hide rivals' scores until the end.
        </p>
      </section>
    </div>
  );
}

function Example({
  word,
  kind,
  ja,
  zh,
}: {
  word: string;
  kind: string;
  ja: string;
  zh: string;
}) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr] items-baseline gap-4 py-3 sm:grid-cols-[5.5rem_7rem_1fr]">
      <span className="text-xl font-bold">{word}</span>
      <span className="hidden text-xs text-muted-foreground sm:inline">{kind}</span>
      <span className="text-muted-foreground">
        <b className="text-foreground">JA</b> {ja}
        <span className="mx-2 opacity-50" aria-hidden="true">·</span>
        <b className="text-foreground">ZH</b> {zh}
      </span>
    </div>
  );
}

export function Tag({
  rel,
  children,
}: {
  rel: "true" | "false" | "partial";
  children: React.ReactNode;
}) {
  return (
    <span
      className={`mr-2 inline-block rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${RELATION_STYLE[rel]}`}
    >
      {children}
    </span>
  );
}

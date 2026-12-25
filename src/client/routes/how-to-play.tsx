import { createFileRoute, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { HowToPlay } from "@/components/HowToPlay";

export const Route = createFileRoute("/how-to-play")({
  head: () => ({
    meta: [
      { title: "Rules — Tandem" },
      { name: "description", content: "Learn Tandem in 30 seconds: false friends, clues, and live rooms." },
    ],
  }),
  component: () => (
    <PageShell
      title="Rules"
      subtitle="Everything you need to play, in thirty seconds."
    >
      <div className="glass rounded-2xl p-6 sm:p-10">
        <HowToPlay />
      </div>
      <div className="mt-8 text-center">
        <Link
          to="/"
          className="inline-block rounded-xl bg-primary px-8 py-3.5 text-base font-bold text-primary-foreground transition hover:brightness-110"
        >
          Play now
        </Link>
      </div>
    </PageShell>
  ),
});

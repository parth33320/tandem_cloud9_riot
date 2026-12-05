import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { isSignedIn, useAuth } from "@/lib/auth";
import { safeRedirect } from "@/lib/guard";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => ({
    redirect: typeof s["redirect"] === "string" ? s["redirect"] : undefined,
  }),
  // Already logged in to Reddit: go straight to where you were headed.
  beforeLoad: ({ search }) => { if (isSignedIn()) throw redirect({ href: safeRedirect(search.redirect) }); },
  component: Login,
});

function Login() {
  const { redirect: to } = Route.useSearch();
  const { signIn } = useAuth();
  const back = safeRedirect(to);
  return (
    <PageShell title="Log in to save" subtitle="Playing as a guest is always free. Log in to Reddit to keep your progress.">
      <div className="glass mx-auto max-w-md rounded-3xl p-8 text-center">
        {back !== "/" && <p className="mb-5 text-sm text-muted-foreground">That page needs you to be logged in to Reddit.</p>}
        <ul className="mb-6 space-y-2 text-left text-sm">
          <li>🪤 Save the words that trick you, and practice them later</li>
          <li>🏆 Put your best games on the leaderboard</li>
          <li>✍️ Add your own false friends to the word pool</li>
          <li>⚙️ Keep your settings on every device</li>
        </ul>
        <button onClick={() => signIn()} className="flex w-full items-center justify-center gap-3 rounded-xl bg-primary py-4 text-lg font-bold text-primary-foreground">
          Log in to Reddit
        </button>
        <p className="mt-4 text-xs text-muted-foreground">Tandem only uses your Reddit username and avatar. It never posts anything for you.</p>
        <Link to="/" className="mt-6 inline-block text-sm underline">Keep playing as a guest</Link>
      </div>
    </PageShell>
  );
}

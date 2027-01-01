import { createFileRoute, Link, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Github } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { Spinner } from "@/components/Spinner";
import { isSignedIn, useAuth } from "@/lib/auth";
import { safeRedirect } from "@/lib/guard";

export const Route = createFileRoute("/login")({
  validateSearch: (s: Record<string, unknown>): { redirect?: string | undefined } => ({
    redirect: typeof s["redirect"] === "string" ? s["redirect"] : undefined,
  }),
  // Already logged in: go straight to where you were headed.
  beforeLoad: ({ search }) => {
    if (isSignedIn()) throw redirect({ href: safeRedirect(search.redirect) });
  },
  component: Login,
});

function Login() {
  const { redirect: to } = Route.useSearch();
  const nav = useNavigate();
  const { me, ready, connecting, authError, signIn, signInWithGithub } = useAuth();
  const back = safeRedirect(to);

  useEffect(() => {
    if (ready && me) {
      void nav({ href: back, replace: true });
    }
  }, [ready, me, back, nav]);

  return (
    <PageShell title="Log in to save" subtitle="Playing as a guest is always free. Log in with GitHub or Reddit to keep your progress.">
      <div className="glass mx-auto max-w-md rounded-3xl p-8 text-center">
        {back !== "/" && <p className="mb-5 text-sm text-muted-foreground">That page needs you to be logged in.</p>}
        <ul className="mb-6 space-y-2 text-left text-sm">
          <li>Save the words that trick you, and practice them later</li>
          <li>Put your best games on the leaderboard</li>
          <li>Add your own false friends to the word pool</li>
          <li>Keep your settings on every device</li>
        </ul>

        <div className="space-y-3">
          <button
            type="button"
            disabled={connecting}
            onClick={() => void signInWithGithub()}
            className="flex w-full items-center justify-center gap-3 rounded-xl bg-primary py-3.5 text-base font-bold text-primary-foreground transition hover:brightness-110 disabled:opacity-50"
          >
            {connecting ? (
              <Spinner label="Connecting…" />
            ) : (
              <>
                <Github className="h-5 w-5" aria-hidden="true" />
                <span>Log in with GitHub</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={connecting}
            onClick={() => signIn()}
            className="flex w-full items-center justify-center gap-3 rounded-xl border border-primary/60 py-3.5 text-base font-semibold text-primary transition hover:bg-primary/10 disabled:opacity-50"
          >
            Log in with Reddit
          </button>
        </div>

        {authError && (
          <p role="alert" className="mt-4 text-xs text-destructive">
            {authError}
          </p>
        )}

        <p className="mt-4 text-xs text-muted-foreground">
          Tandem only uses your username and avatar. It never posts anything for you.
        </p>
        <Link to="/" className="mt-6 inline-flex min-h-11 items-center text-sm underline underline-offset-4 hover:text-foreground">
          Keep playing as a guest
        </Link>
      </div>
    </PageShell>
  );
}

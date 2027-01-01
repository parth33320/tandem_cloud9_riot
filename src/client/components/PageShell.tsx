import { Link } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { SettingsSheet } from "./SettingsSheet";
import table from "@/assets/table-felt.svg";

const LINKS = [
  { to: "/", label: "Play" },
  { to: "/words", label: "Words" },
  { to: "/leaderboard", label: "Ranks" },
  { to: "/how-to-play", label: "Rules" },
  { to: "/journal", label: "Journal" },
] as const;

/** Minimal three-zone top navigation bar shared by every page except an active room. */
export function SiteNav() {
  const { me, ready } = useAuth();
  const [open, setOpen] = useState(false);

  return (
    <header className="relative z-20 px-5 py-5 sm:px-8">
      <nav aria-label="Main" className="mx-auto flex max-w-5xl items-center justify-between gap-8">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center font-display text-2xl font-bold tracking-tight gold-text whitespace-nowrap shrink-0"
        >
          Tandem
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              activeOptions={{ exact: l.to === "/" }}
              className="inline-flex min-h-11 min-w-11 items-center justify-center whitespace-nowrap shrink-0 text-sm text-muted-foreground underline-offset-8 transition-colors hover:text-foreground hover:underline"
              activeProps={{ className: "text-foreground underline decoration-primary/70" }}
            >
              {l.label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-4 shrink-0 md:flex">
          {ready && me && (
            <Link
              to="/me"
              className="inline-flex min-h-11 items-center whitespace-nowrap text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "text-primary" }}
            >
              {me.username}
            </Link>
          )}
          <SettingsSheet />
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-foreground transition-colors hover:bg-secondary/60 md:hidden"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen(!open)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div className="mx-auto mt-3 flex max-w-5xl flex-col gap-1 border-t border-border/50 pt-3 md:hidden">
          {LINKS.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              activeOptions={{ exact: l.to === "/" }}
              className="flex min-h-11 items-center rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground"
              activeProps={{ className: "text-foreground bg-secondary/40" }}
            >
              {l.label}
            </Link>
          ))}
          {ready && me && (
            <Link
              to="/me"
              onClick={() => setOpen(false)}
              className="flex min-h-11 items-center rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-secondary/50 hover:text-foreground"
            >
              {me.username}
            </Link>
          )}
          <div className="px-3 py-2">
            <SettingsSheet />
          </div>
        </div>
      )}
    </header>
  );
}

/** Background, nav, a centered page column and a quiet footer. */
export function PageShell({
  title,
  subtitle,
  children,
  wide = false,
}: {
  title?: string;
  subtitle?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <img
        src={table}
        alt=""
        className="tbl-felt pointer-events-none fixed inset-0 h-full w-full object-contain opacity-20"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-background/55 via-background/85 to-background" />
      <SiteNav />
      <main
        className={`relative z-10 mx-auto w-full flex-1 px-5 pb-16 sm:px-8 ${
          wide ? "max-w-5xl" : "max-w-3xl"
        }`}
      >
        {title && (
          <div className="mb-10 mt-6 text-center">
            <h1 className="gold-text font-display text-5xl font-bold [text-wrap:balance] sm:text-6xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
                {subtitle}
              </p>
            )}
          </div>
        )}
        {children}
      </main>
      <Footer />
    </div>
  );
}

export function Footer() {
  return (
    <footer className="relative z-10 border-t border-border/40 px-5 py-6 text-center text-xs text-muted-foreground">
      <span>Tandem</span>
      <span className="mx-2 opacity-50" aria-hidden="true">·</span>
      <span>Chinese × Japanese false friends</span>
    </footer>
  );
}

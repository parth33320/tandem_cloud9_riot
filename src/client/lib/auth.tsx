// Who is playing, shared by every page. On Reddit there is no separate sign-in: a logged-in Redditor is
// already known to the game. Logged-out visitors can still play; saving progress asks them to log in to Reddit.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { context, showLoginPrompt } from "@devvit/web/client";
import { api, type Me } from "./api";
import { useSettings, type Theme } from "./settings";
import type { Lang } from "./host";

type Auth = {
  me: Me | null;
  /** False until we know who is playing. */
  ready: boolean;
  /** Opens Reddit's login prompt (logged-out visitors only). */
  signIn: (redirect?: string) => void;
  refresh: () => Promise<void>;
};
const Ctx = createContext<Auth>({ me: null, ready: false, signIn: () => {}, refresh: async () => {} });

/** True when this visitor is logged in to Reddit. */
export const isSignedIn = () => !!context.userId;

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const { s, set } = useSettings();
  const loaded = useRef(false);

  const refresh = useCallback(async () => {
    if (!isSignedIn()) { setMe(null); setReady(true); return; }
    try {
      const m = await api<Me>("/me");
      setMe(m);
      // Bring this player's saved settings to any device they play on (one settings row per player).
      if (m.settings && !loaded.current) {
        loaded.current = true;
        const { dir, lang, voice, theme, muted } = m.settings;
        set({ dir, lang: lang as Lang, voice, theme: theme as Theme, muted });
      } else loaded.current = true;
    } catch { setMe(null); }
    setReady(true);
  }, [set]);

  useEffect(() => { void refresh(); }, []);

  // Save setting changes to the account (after the first load, debounced).
  const first = useRef(true);
  useEffect(() => {
    if (!me || !loaded.current) return;
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => {
      api("/me/settings", { method: "PATCH", body: { dir: s.dir, lang: s.lang, voice: s.voice, theme: s.theme, muted: s.muted } }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [me?.id, s.dir, s.lang, s.voice, s.theme, s.muted]);

  const signIn = () => showLoginPrompt();
  return <Ctx.Provider value={{ me, ready, signIn, refresh }}>{children}</Ctx.Provider>;
}
export const useAuth = () => useContext(Ctx);

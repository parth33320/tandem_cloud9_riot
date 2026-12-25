// Who is playing, shared by every page. Supports both Reddit (when embedded in Devvit) and GitHub OAuth.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { context, showLoginPrompt } from "./devvit-shim";
import { API_URL } from "./config";
import { api, type Me } from "./api";
import { useSettings, type Theme } from "./settings";
import type { Lang } from "./host";

type Auth = {
  me: Me | null;
  /** False until we know who is playing. */
  ready: boolean;
  /** True while the GitHub OAuth popup flow is running. */
  connecting: boolean;
  /** Last OAuth error message, if any. */
  authError: string | null;
  /** Whether server-side GitHub OAuth env vars are configured. */
  githubConfigured: boolean;
  /** Opens Reddit's login prompt (logged-out visitors only). */
  signIn: (redirect?: string) => void;
  /** Opens GitHub OAuth in a popup directly on github.com. */
  signInWithGithub: () => Promise<boolean>;
  /** Clears the server-side GitHub session cookie. */
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
};

const Ctx = createContext<Auth>({
  me: null,
  ready: false,
  connecting: false,
  authError: null,
  githubConfigured: true,
  signIn: () => {},
  signInWithGithub: async () => false,
  signOut: async () => {},
  refresh: async () => {},
});

let sessionSignedIn = false;

/** True when this visitor is logged in via Reddit or an active GitHub session. */
export const isSignedIn = () => !!context.userId || sessionSignedIn;

export function isTrustedOAuthOrigin(origin: string): boolean {
  return origin === window.location.origin;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [ready, setReady] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [githubConfigured, setGithubConfigured] = useState(true);
  const { s, set } = useSettings();
  const loaded = useRef(false);
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<number | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimerRef.current !== null) {
      window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  const refresh = useCallback(async () => {
    let hasSession = !!context.userId;
    if (!hasSession) {
      try {
        const res = await fetch(`${API_URL}/api/auth/status`, { credentials: "include" });
        if (res.ok) {
          const status = (await res.json()) as { connected?: boolean; githubConfigured?: boolean };
          hasSession = Boolean(status.connected);
          if (typeof status.githubConfigured === "boolean") {
            setGithubConfigured(status.githubConfigured);
          }
        }
      } catch {
        hasSession = false;
      }
    }
    sessionSignedIn = hasSession;
    if (!hasSession) {
      setMe(null);
      setReady(true);
      return;
    }
    try {
      const m = await api<Me>("/me");
      setMe(m);
      // Bring this player's saved settings to any device they play on (one settings row per player).
      if (m.settings && !loaded.current) {
        loaded.current = true;
        const { dir, lang, voice, theme, muted } = m.settings;
        set({ dir, lang: lang as Lang, voice, theme: theme as Theme, muted });
      } else loaded.current = true;
    } catch {
      sessionSignedIn = false;
      setMe(null);
    }
    setReady(true);
  }, [set]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!isTrustedOAuthOrigin(event.origin)) return;
      if (popupRef.current && event.source && event.source !== popupRef.current) return;
      const data = event.data as { type?: string; error?: string } | null;
      if (!data || typeof data !== "object") return;
      if (data.type === "OAUTH_AUTH_SUCCESS") {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setAuthError(null);
        void refresh();
      } else if (data.type === "OAUTH_AUTH_ERROR") {
        stopPolling();
        popupRef.current = null;
        setConnecting(false);
        setAuthError(data.error || "GitHub sign-in failed. Please try again.");
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      stopPolling();
    };
  }, [refresh, stopPolling]);

  // Save setting changes to the account (after the first load, debounced).
  const first = useRef(true);
  useEffect(() => {
    if (!me || !loaded.current) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      api("/me/settings", {
        method: "PATCH",
        body: { dir: s.dir, lang: s.lang, voice: s.voice, theme: s.theme, muted: s.muted },
      }).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [me?.id, s.dir, s.lang, s.voice, s.theme, s.muted]);

  const signIn = () => showLoginPrompt();

  const signInWithGithub = useCallback(async (): Promise<boolean> => {
    setConnecting(true);
    setAuthError(null);
    stopPolling();
    try {
      const res = await fetch(`${API_URL}/api/auth/url`, { credentials: "include" });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setAuthError(data.error || "GitHub login is not available right now.");
        setConnecting(false);
        return false;
      }
      const authWindow = window.open(data.url, "oauth_popup", "width=600,height=700");
      if (!authWindow) {
        setAuthError("Popup was blocked. Allow popups for this site and try again.");
        setConnecting(false);
        return false;
      }
      popupRef.current = authWindow;
      pollTimerRef.current = window.setInterval(() => {
        if (!popupRef.current || popupRef.current.closed) {
          stopPolling();
          popupRef.current = null;
          setConnecting(false);
          void refresh();
        }
      }, 500);
      return true;
    } catch {
      setAuthError("Could not start GitHub sign-in. Please try again.");
      setConnecting(false);
      return false;
    }
  }, [refresh, stopPolling]);

  const signOut = useCallback(async () => {
    try {
      await fetch(`${API_URL}/api/auth/logout`, { method: "POST", credentials: "include" });
    } catch {
      // Clear local state regardless.
    }
    sessionSignedIn = false;
    loaded.current = false;
    setMe(null);
    setAuthError(null);
  }, []);

  return (
    <Ctx.Provider
      value={{
        me,
        ready,
        connecting,
        authError,
        githubConfigured,
        signIn,
        signInWithGithub,
        signOut,
        refresh,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export const useAuth = () => useContext(Ctx);

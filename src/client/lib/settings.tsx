import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "./host";
import type { Direction } from "./content";
import { DEFAULT_AVATAR, type Avatar } from "@/components/horror/art";

export type Theme = "felt" | "library" | "neon" | "ink" | "lacquer";
export type HostTone = "clean" | "spicy";
export const THEMES: { id: Theme; label: string }[] = [
  { id: "felt", label: "Casino Felt" },
  { id: "library", label: "Midnight Library" },
  { id: "neon", label: "Tokyo Neon" },
  { id: "ink", label: "Ink & Paper" },
  { id: "lacquer", label: "Lacquer Red" },
];

export const DIRECTIONS: { id: Direction; label: string; hint: string }[] = [
  { id: "zh2ja", label: "Chinese", hint: "You know Chinese — guess the Japanese meaning." },
  { id: "ja2zh", label: "Japanese", hint: "You know Japanese — guess the Chinese meaning." },
  { id: "en", label: "Neither", hint: "Play in English — guess either language." },
];
export type Settings = { name: string; lang: Lang; voice: string; theme: Theme; muted: boolean; dir: Direction; forceCloud: boolean; hostTone: HostTone; /** Horror: no flickering light and no flashes (also used when the phone asks for reduced motion). */ noFlash: boolean;
  /** The player's own mugshot in the ability rail. */ avatar: Avatar;
  /** The host reads the card's word aloud before the clock starts. Off: the clock starts without waiting for me. */ readCard: boolean;
  /** The Horror mode switch on the menu (kept on this device; entering a horror room turns it on). */ horrorMode: boolean };
const DEFAULT: Settings = { name: "", lang: "en", voice: "", theme: "felt", muted: false, dir: "zh2ja", forceCloud: false, hostTone: "clean", noFlash: false, avatar: DEFAULT_AVATAR, readCard: true, horrorMode: false };

const Ctx = createContext<{ s: Settings; set: (p: Partial<Settings>) => void }>({ s: DEFAULT, set: () => {} });

function loadStoredSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT;
  try {
    const raw = localStorage.getItem("tandem-settings");
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...DEFAULT, ...parsed, avatar: { ...DEFAULT_AVATAR, ...(parsed?.avatar ?? {}) } };
    }
  } catch {}
  return DEFAULT;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(loadStoredSettings);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", s.theme);
    document.documentElement.dataset.skin = s.horrorMode ? "horror" : "parlor";
    // The table always reads left-to-right; only Arabic host text is marked rtl where it's shown.
    document.documentElement.dir = "ltr";
    document.documentElement.lang = s.lang;
  }, [s.theme, s.lang, s.horrorMode]);
  const set = (p: Partial<Settings>) =>
    setS((prev) => {
      const next = { ...prev, ...p };
      try { localStorage.setItem("tandem-settings", JSON.stringify(next)); } catch {}
      return next;
    });
  return <Ctx.Provider value={{ s, set }}>{children}</Ctx.Provider>;
}
export const useSettings = () => useContext(Ctx);

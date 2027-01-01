import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "./host";
import type { Direction } from "./content";
import { AVATAR_GLASSES, AVATAR_HAIR, AVATAR_HATS, AVATAR_SKINS, AVATAR_STYLES, DEFAULT_AVATAR, type Avatar } from "@/components/horror/art";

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
export const DEFAULT_SETTINGS: Settings = DEFAULT;

/** Stored settings come from this device and may be old, edited or broken: keep each value only if it is valid. */
export function sanitizeSettings(raw: unknown): Settings {
  const p = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const bool = (k: keyof Settings) => (typeof p[k] === "boolean" ? (p[k] as boolean) : (DEFAULT[k] as boolean));
  const str = (k: keyof Settings, max: number) => (typeof p[k] === "string" ? (p[k] as string).slice(0, max) : (DEFAULT[k] as string));
  const oneOf = <T extends string>(k: keyof Settings, ok: readonly T[]) => (ok.includes(p[k] as T) ? (p[k] as T) : (DEFAULT[k] as T));
  const a = p["avatar"] && typeof p["avatar"] === "object" ? (p["avatar"] as Record<string, unknown>) : {};
  const idx = (k: keyof Avatar, n: number) => (Number.isInteger(a[k]) && (a[k] as number) >= 0 && (a[k] as number) < n ? (a[k] as number) : DEFAULT_AVATAR[k]);
  return {
    name: str("name", 40), lang: str("lang", 12) as Lang, voice: str("voice", 200),
    theme: oneOf("theme", THEMES.map((t) => t.id)), dir: oneOf("dir", DIRECTIONS.map((d) => d.id)), hostTone: oneOf("hostTone", ["clean", "spicy"] as const),
    muted: bool("muted"), forceCloud: bool("forceCloud"), noFlash: bool("noFlash"), readCard: bool("readCard"), horrorMode: bool("horrorMode"),
    avatar: { style: idx("style", AVATAR_STYLES.length), skin: idx("skin", AVATAR_SKINS.length), hair: idx("hair", AVATAR_HAIR.length), glasses: idx("glasses", AVATAR_GLASSES.length), hat: idx("hat", AVATAR_HATS.length) },
  };
}

const Ctx = createContext<{ s: Settings; set: (p: Partial<Settings>) => void }>({ s: DEFAULT, set: () => {} });

/** Settings saved on this device. A missing, blocked or broken store gives the defaults. */
export function loadStoredSettings(storage: Pick<Storage, "getItem"> | null = typeof window === "undefined" ? null : window.localStorage): Settings {
  if (!storage) return DEFAULT;
  try {
    const raw = storage.getItem("tandem-settings");
    if (raw) return sanitizeSettings(JSON.parse(raw));
  } catch {}
  return DEFAULT;
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(() => loadStoredSettings());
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

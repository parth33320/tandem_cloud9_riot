import { useEffect, useState } from "react";
import { Settings } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { LANGS, LINES, EDGE_TTS_ENABLED, failedVoices, speak, voicesFor, type Lang } from "@/lib/host";
import { EDGE_VOICES } from "@/lib/edge-voices";
import { THEMES, useSettings } from "@/lib/settings";
import { useAuth } from "@/lib/auth";
import { KitSwitch } from "@/components/kit/controls";
import { AVATAR_GLASSES, AVATAR_HAIR, AVATAR_HATS, AVATAR_SKINS, AVATAR_STYLES, ThreatFace, type Avatar, type Mood } from "@/components/horror/art";

/** Minimal slide-out settings panel. */
export function SettingsSheet({ className = "", open, onOpenChange, hideTrigger }: { className?: string; open?: boolean; onOpenChange?: (o: boolean) => void; hideTrigger?: boolean }) {
  const { s, set } = useSettings();
  const { me } = useAuth();
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [hear, setHear] = useState<"idle" | "playing" | "failed">("idle");
  const [failed, setFailed] = useState<string[]>([]);

  useEffect(() => setFailed(failedVoices()), []);
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    const load = () => setVoices(voicesFor(s.lang));
    load();
    window.speechSynthesis?.addEventListener("voiceschanged", load);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", load);
  }, [s.lang]);

  const usable = voices.filter((v) => !failed.includes(v.name));
  const test = async () => {
    setHear("playing");
    const r = await speak(LINES[s.lang].welcome(s.name || me?.username || "friend"), s.lang, s.voice);
    setFailed(failedVoices());
    setHear(r.ok ? "idle" : "failed");
  };

  return (
    <Sheet {...(open !== undefined ? { open, onOpenChange } : {})}>
      {!hideTrigger && <SheetTrigger
        aria-label="Settings"
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground ${className}`}
      >
        <Settings className="h-4 w-4" aria-hidden="true" />
        <span>Settings</span>
      </SheetTrigger>}
      <SheetContent className="overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="font-display text-3xl">Settings</SheetTitle>
          <SheetDescription>Saved automatically on this device.</SheetDescription>
        </SheetHeader>
        <div className="mt-6 space-y-6">
          <Group label="Sound">
            <div className="grid grid-cols-2 gap-2">
              <Chip active={!s.muted} onClick={() => set({ muted: false })}>On</Chip>
              <Chip active={s.muted} onClick={() => set({ muted: true })}>Muted</Chip>
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-sm">
              <span>Read card aloud</span>
              <KitSwitch on={s.readCard} onChange={(v) => set({ readCard: v })} name="Read card aloud" />
            </div>
          </Group>

          <Group label="Horror mode">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span>Flashing lights</span>
              <KitSwitch on={!s.noFlash} onChange={(v) => set({ noFlash: !v })} name="Flashing lights" />
            </div>
            <div className="mt-2 flex items-center justify-between gap-3 text-sm">
              <span>Scary sounds</span>
              <KitSwitch on={!s.muted} onChange={(v) => set({ muted: !v })} name="Scary sounds" />
            </div>
          </Group>

          <AvatarPicker avatar={s.avatar} onChange={(a) => set({ avatar: a })} />

          <Group label="Theme">
            <div className="grid grid-cols-2 gap-2">
              {THEMES.map((t) => (
                <Chip key={t.id} active={s.theme === t.id} onClick={() => set({ theme: t.id })}>
                  {t.label}
                </Chip>
              ))}
            </div>
          </Group>

          <Group label="Host language">
            <div className="grid grid-cols-3 gap-2">
              {LANGS.map((l) => (
                <Chip key={l.code} active={s.lang === l.code} onClick={() => set({ lang: l.code as Lang, voice: "" })}>
                  {l.label}
                </Chip>
              ))}
            </div>
          </Group>

          <Group label="Host tone">
            <div className="grid grid-cols-2 gap-2">
              <Chip active={s.hostTone === "clean"} onClick={() => set({ hostTone: "clean" })}>Clean</Chip>
              <Chip active={s.hostTone === "spicy"} onClick={() => set({ hostTone: "spicy" })}>Spicy</Chip>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Late-night radio banter. Spicy turns up the roasts without profanity.
            </p>
          </Group>

          <Group label="Voice">
            <div className="flex gap-2">
              <select
                value={s.voice}
                onChange={(e) => set({ voice: e.target.value })}
                className="w-0 min-w-0 flex-1 truncate rounded-lg border border-input bg-background/60 px-3 py-2 text-sm"
              >
                <option value="">Default</option>
                {EDGE_TTS_ENABLED &&
                  EDGE_VOICES[s.lang].map((v) => (
                    <option key={v.name} value={v.name}>{v.label}</option>
                  ))}
                {usable.length > 0 && (
                  <optgroup label="Device voices">
                    {usable.map((v, i) => (
                      <option key={v.name} value={v.name}>Voice {i + 1}</option>
                    ))}
                  </optgroup>
                )}
              </select>
              <button
                type="button"
                onClick={test}
                disabled={hear === "playing"}
                className="shrink-0 rounded-lg border border-input px-4 text-sm transition-colors hover:bg-secondary disabled:opacity-50"
              >
                {hear === "playing" ? "…" : "Test"}
              </button>
            </div>
            {hear === "failed" && (
              <p className="mt-2 text-xs text-muted-foreground">Couldn't play that voice.</p>
            )}
          </Group>

          <Group label="Smart hints">
            <div className="grid grid-cols-2 gap-2">
              <Chip active={!s.forceCloud} onClick={() => set({ forceCloud: false })}>Auto</Chip>
              <Chip active={s.forceCloud} onClick={() => set({ forceCloud: true })}>Cloud</Chip>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Auto uses your browser when available for faster hints.
            </p>
          </Group>
        </div>
      </SheetContent>
    </Sheet>
  );
}

const MOODS: Mood[] = ["calm", "strained", "agitated", "flinch", "relief"];
/** One-tap picker for the face in the ability rail: a live preview, then a row of chips per part. Saved with the settings. */
function AvatarPicker({ avatar, onChange }: { avatar: Avatar; onChange: (a: Avatar) => void }) {
  const row = (label: string, key: keyof Avatar, names: readonly string[], swatch?: (i: number) => string) => (
    <div className="mt-2">
      <p className="mb-1 text-xs text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
        {names.map((n, i) => (
          <button key={n} type="button" aria-pressed={avatar[key] === i} aria-label={`${label}: ${n}`} data-testid={`avatar-${key}-${i}`}
            onClick={() => onChange({ ...avatar, [key]: i })}
            className={`flex min-h-[44px] min-w-[44px] items-center gap-1.5 rounded-md border px-2 text-xs transition-colors ${avatar[key] === i ? "border-primary bg-primary/20" : "border-input hover:bg-secondary"}`}>
            {swatch && <span aria-hidden="true" className="inline-block h-4 w-4 rounded-sm border border-black/40" style={{ background: swatch(i) }} />}
            <span>{n}</span>
          </button>
        ))}
      </div>
    </div>
  );
  return (
    <Group label="Your face (Horror mode)">
      <div className="flex items-center gap-3" data-testid="avatar-preview">
        <ThreatFace avatar={avatar} mood="calm" size={48} />
        <div className="flex gap-1" aria-label="How it reacts">
          {MOODS.map((m) => <ThreatFace key={m} avatar={avatar} mood={m} size={28} />)}
        </div>
      </div>
      {row("Style", "style", AVATAR_STYLES)}
      {row("Skin", "skin", AVATAR_SKINS.map((x) => x.name), (i) => AVATAR_SKINS[i]!.fill)}
      {row("Hair", "hair", AVATAR_HAIR)}
      {row("Glasses", "glasses", AVATAR_GLASSES)}
      {row("Hat", "hat", AVATAR_HATS)}
    </Group>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-xs font-medium text-muted-foreground">{label}</h3>
      {children}
    </section>
  );
}

export function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-input hover:bg-secondary"
      }`}
    >
      {children}
    </button>
  );
}

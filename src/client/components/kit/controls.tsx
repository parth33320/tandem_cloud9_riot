import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type KeyboardEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./icons";

/** Drawn once per page: the rough-edge filter used by the horror theme. */
export function KitDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        <filter id="kit-scratch" x="-5%" y="-5%" width="110%" height="110%">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" />
        </filter>
        <radialGradient id="kit-wax" cx="35%" cy="30%">
          <stop offset="0" stopColor="#d4474c" />
          <stop offset=".6" stopColor="#9c1f24" />
          <stop offset="1" stopColor="#5e0f13" />
        </radialGradient>
      </defs>
    </svg>
  );
}

const SEAL_PATH = (() => {
  const pts: string[] = [];
  for (let i = 0; i < 140; i++) {
    const t = (i / 140) * Math.PI * 2;
    const r = 38 + 3.2 * Math.cos(14 * t);
    pts.push(`${(50 + r * Math.cos(t) * 1.2).toFixed(1)},${(50 + r * Math.sin(t) * 1.2).toFixed(1)}`);
  }
  return `M${pts.join("L")}Z`;
})();

/** Press and hold for this long to show the name of an icon button. */
const LONG_PRESS_MS = 450;

export type KitButtonProps = {
  variant?: "token" | "seal" | "tag" | "plank" | undefined;
  icon?: IconName | undefined;
  /** Accessible name; also the long-press bubble text for icon buttons. */
  name: string;
  /** Visible text (rows, planks, seals). */
  children?: ReactNode | undefined;
  /** Small second line, e.g. a cost. */
  sub?: ReactNode | undefined;
  /** Greyed: the button cannot be used. `reason` is shown on long press and read out. */
  disabled?: boolean | undefined;
  reason?: string | undefined;
  /** A request is in flight. */
  waiting?: boolean | undefined;
  /** Toggled-on look (picked answer, shield up). */
  on?: boolean | undefined;
  onClick?: () => void | undefined;
  className?: string | undefined;
  size?: number | undefined;
  /** Letter badge for answer rows. */
  letter?: string | undefined;
  testId?: string | undefined;
  /** Extra data attributes (e.g. data-choice-idx). */
  dataset?: Record<string, string | number>;
  /** Small number in the corner (cost, count). */
  badge?: ReactNode | undefined;
  /** Drawn inside the button, under the label (e.g. hold progress). */
  overlay?: ReactNode | undefined;
  /** Not interactive and not greyed (result rows). */
  staticRow?: boolean | undefined;
  /** One line on what it does, shown in the tooltip (hover, keyboard focus, long press). Falls back to the name. */
  description?: string | undefined;
};

/** Text for a button's tooltip: the reason when it is greyed, else what it does. */
export function tipText(name: string, description?: string, reason?: string, grey?: boolean) {
  if (grey && reason) return `${name}: ${reason}`;
  return description ? `${name}: ${description}` : name;
}

/**
 * Portaled tooltip that wraps text cleanly, flips below near the top edge (or inside top bars),
 * and clamps horizontally inside the viewport so it never clips inside scrolling sheets or borders.
 */
export function KitTip({ anchorRef, text }: { anchorRef: RefObject<HTMLElement | null>; text: string }) {
  const tipRef = useRef<HTMLSpanElement | null>(null);
  const [pos, setPos] = useState<{ left: number; top: number; below: boolean; skin?: string | undefined; ready: boolean }>({
    left: 0, top: 0, below: false, ready: false,
  });

  useLayoutEffect(() => {
    const update = () => {
      const anchor = anchorRef.current;
      const tip = tipRef.current;
      if (!anchor || !tip) return;
      const ar = anchor.getBoundingClientRect();
      const tr = tip.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const pad = 10;
      const gap = 8;
      const forceBelow = !!anchor.closest(".tbl-bar, .home-top") || ar.top < 90 || ar.top < tr.height + gap + pad;
      const rawLeft = ar.left + ar.width / 2 - tr.width / 2;
      const left = Math.max(pad, Math.min(vw - tr.width - pad, rawLeft));
      const rawTop = forceBelow ? ar.bottom + gap : ar.top - tr.height - gap;
      const top = Math.max(pad, Math.min(vh - tr.height - pad, rawTop));
      const skin = anchor.closest("[data-skin]")?.getAttribute("data-skin") ?? undefined;
      setPos({ left, top, below: forceBelow, skin, ready: true });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchorRef, text]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <span
      ref={tipRef}
      className={`kb-tip ${pos.below ? "is-below" : ""}`}
      data-skin={pos.skin}
      role="status"
      style={{ left: pos.left, top: pos.top, visibility: pos.ready ? "visible" : "hidden" }}
    >
      {text}
    </span>,
    document.body,
  );
}

/** Hover/focus wrapper that shows a wrapped tooltip for non-button labels (e.g., perk names in sheets). */
export function KitTipAnchor({ text, className = "", children }: { text?: string | undefined; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const hide = () => setOpen(false);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [open]);
  return (
    <span
      ref={ref}
      className={className}
      tabIndex={text ? 0 : undefined}
      onPointerEnter={(e) => { if (e.pointerType === "mouse" && text) setOpen(true); }}
      onPointerLeave={() => setOpen(false)}
      onFocus={(e) => { if (text && e.currentTarget.matches(":focus-visible")) setOpen(true); }}
      onBlur={() => setOpen(false)}
    >
      {children}
      {open && text && <KitTip anchorRef={ref} text={text} />}
    </span>
  );
}

export function KitButton({ variant = "token", icon, name, children, sub, disabled, reason, waiting, on, onClick, className = "", size, letter, testId, dataset, badge, overlay, staticRow, description }: KitButtonProps) {
  const [tip, setTip] = useState(false);
  // Hover (mouse) and keyboard focus show the tooltip for as long as they last; a tap or long press shows it briefly.
  const [hover, setHover] = useState(false);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  // Answer rows already show their text: they only explain themselves when greyed.
  const answerRow = variant === "tag" && !!letter;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shown = useRef(false);
  const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  useEffect(() => clear, []);
  useEffect(() => {
    if (!tip) return;
    const t = setTimeout(() => setTip(false), 1800);
    return () => clearTimeout(t);
  }, [tip]);
  const down = () => {
    shown.current = false;
    clear();
    timer.current = setTimeout(() => { shown.current = true; setTip(true); }, LONG_PRESS_MS);
  };
  const up = () => clear();
  const grey = !!disabled;
  const label = grey && reason ? `${name}. ${reason}` : name;
  const data: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(dataset ?? {})) data[`data-${k}`] = v;
  return (
    <span ref={wrapRef} className={`kb-wrap ${variant === "tag" || variant === "plank" ? "kb-wrap-block" : ""}`}>
      <button
        type="button"
        data-testid={testId}
        {...data}
        aria-label={variant === "token" ? label : undefined}
        aria-disabled={grey || waiting || undefined}
        aria-pressed={on === undefined ? undefined : on}
        aria-busy={waiting || undefined}
        title={undefined}
        onPointerDown={down}
        onPointerUp={up}
        onPointerEnter={(e) => { if (e.pointerType === "mouse" && !staticRow && !answerRow) setHover(true); }}
        onPointerLeave={() => { up(); setHover(false); }}
        onPointerCancel={up}
        onFocus={(e) => { if (!staticRow && !answerRow && e.currentTarget.matches(":focus-visible")) setHover(true); }}
        onBlur={() => setHover(false)}
        onContextMenu={(e) => { if (variant === "token") e.preventDefault(); }}
        onClick={(e) => {
          if (shown.current) { shown.current = false; e.preventDefault(); return; }
          if (grey || waiting) { if (reason) setTip(true); return; }
          onClick?.();
        }}
        style={size ? { width: size, height: size } : undefined}
        tabIndex={staticRow ? -1 : undefined}
        className={`kb kb-${variant} ${staticRow ? "kb-static" : ""} ${grey ? "is-grey" : ""} ${waiting ? "is-wait" : ""} ${on ? "is-on" : ""} ${className}`}
      >
        {variant === "seal" && (
          <svg className="kb-sealbg" viewBox="0 0 100 100" aria-hidden="true">
            <path d={SEAL_PATH} fill="url(#kit-wax)" />
            <circle cx="50" cy="50" r="30" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="2" />
          </svg>
        )}
        {overlay}
        {variant === "tag" && letter && <span className="kb-letter">{letter}</span>}
        <span className="kb-in">
          {icon && <Icon name={icon} size={variant === "token" ? 28 : 22} />}
          {children !== undefined && <span className="kb-text">{children}</span>}
          {sub !== undefined && <span className="kb-sub">{sub}</span>}
        </span>
        {waiting && (
          <span className="kb-wait" aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 1-9 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
          </span>
        )}
        {badge !== undefined && <span className="kb-badge" aria-hidden="true">{badge}</span>}
        {grey && <span className="kb-slash" aria-hidden="true" />}
      </button>
      {(tip || hover) && (!answerRow || (grey && reason)) && (
        <KitTip anchorRef={wrapRef} text={tipText(name, description, reason, grey)} />
      )}
    </span>
  );
}

/** Our own on/off switch (no browser checkbox). */
export function KitSwitch({ on, onChange, name, description }: { on: boolean; onChange: (v: boolean) => void; name: string; description?: string | undefined }) {
  const [hover, setHover] = useState(false);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  return (
    <span ref={wrapRef} className="kb-wrap">
    {hover && description && <KitTip anchorRef={wrapRef} text={`${name}: ${description}`} />}
    <button type="button" role="switch" aria-checked={on} aria-label={name} onClick={() => onChange(!on)} className="kit-switch"
      onPointerEnter={(e) => { if (e.pointerType === "mouse") setHover(true); }} onPointerLeave={() => setHover(false)}
      onFocus={(e) => { if (e.currentTarget.matches(":focus-visible")) setHover(true); }} onBlur={() => setHover(false)}>
      <span className="kit-knob" />
      <span className="kit-switch-word" aria-hidden="true">{on ? "On" : "Off"}</span>
    </button>
    </span>
  );
}

/** Our own tick box. */
export function KitCheck({ on, onChange, name }: { on: boolean; onChange: (v: boolean) => void; name: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={name} onClick={() => onChange(!on)} className="kit-check">
      {on && <Icon name="check" size={24} />}
    </button>
  );
}

/** Our own dropdown (no browser select). Options list opens under the button. */
export function KitSelect<T extends string>({ value, options, onChange, name, disabledIds }: {
  value: T | ""; options: { id: T; label: string; note?: string; disabled?: boolean }[]; onChange: (v: T) => void; name: string; disabledIds?: string[];
}) {
  const [open, setOpen] = useState(false);
  const cur = options.find((o) => o.id === value);
  const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
  return (
    <div className="kit-select" onKeyDown={onKey}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={name} onClick={() => setOpen((o) => !o)} className="kit-select-head">
        <span className="truncate">{cur?.label ?? name}</span>
        <Icon name="chevron" size={18} />
      </button>
      {open && (
        <ul role="listbox" aria-label={name} className="kit-select-list">
          {options.map((o) => (
            <li key={o.id} role="option" aria-selected={o.id === value} aria-disabled={o.disabled || disabledIds?.includes(o.id) || undefined}>
              <button type="button" disabled={o.disabled || disabledIds?.includes(o.id)} onClick={() => { onChange(o.id); setOpen(false); }}>
                <span>{o.label}</span>
                {o.note && <span className="kit-note">{o.note}</span>}
                {o.id === value && <Icon name="check" size={18} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Bottom sheet used for chat, reactions, targets and the full standings. Rectangular, never a pill. */
export function Sheet({ open, onClose, title, children, testId }: { open: boolean; onClose: () => void; title: string; children: ReactNode; testId?: string }) {
  useEffect(() => {
    if (!open) return;
    const on = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="kit-sheet-root" data-testid={testId}>
      <button type="button" aria-label="Close" className="kit-sheet-dim" onClick={onClose} />
      <section role="dialog" aria-modal="true" aria-label={title} className="kit-sheet">
        <header className="kit-sheet-head">
          <h3>{title}</h3>
          <KitButton variant="token" icon="close" name="Close" size={44} onClick={onClose} />
        </header>
        <div className="kit-sheet-body">{children}</div>
      </section>
    </div>
  );
}

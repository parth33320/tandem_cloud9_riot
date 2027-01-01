import { useEffect, useMemo, useState, useRef } from "react";
import type { Glyph, GlyphPart } from "../../../shared/glyphs";

export const OBSERVE_STEP_MS = 1200;

/** Callout item with computed SVG layout positions. */
export interface CalloutItem {
  key: string;
  ch: string;
  label: string;
  kind: "char" | "part";
  charIndex: number;
  partIndex?: number;
  glyph?: Glyph;
  part?: GlyphPart;
  /** Normalized anchor point [x,y] in 0..1 character space. */
  anchor: [number, number];
  /** Target gutter: 'left' | 'right' | 'top' | 'bottom'. */
  gutter: "left" | "right" | "top" | "bottom";
  /** SVG coordinates for leader line: [fromX, fromY, toX, toY] in canvas space. */
  leader?: [number, number, number, number];
  /** Label position in canvas space. */
  labelPos?: [number, number];
}

/** Characters in order, each followed by its parts. */
export function buildCalloutSequence(
  word: string,
  glyphs: Record<string, Glyph>,
  canvasWidth: number,
  charHeight: number,
  gutterSize: number
): CalloutItem[] {
  const items: CalloutItem[] = [];
  const charWidth = canvasWidth / word.length;
  const totalHeight = charHeight + gutterSize * 2; // top + bottom gutters

  [...word].forEach((ch, charIndex) => {
    const g = glyphs[ch];
    if (!g) return;

    // Whole character anchor: bottom center
    items.push({
      key: `c${charIndex}`,
      ch,
      label: g.label || ch,
      kind: "char",
      charIndex,
      glyph: g,
      anchor: [0.5, 0.95],
      gutter: "bottom",
    });

    // Parts
    g.parts.forEach((p, partIndex) => {
      const anchor = p.anchor ?? [0.5, 0.5];
      // Determine gutter based on anchor position and character position
      let gutter: "left" | "right" | "top" | "bottom" = "top";
      if (charIndex === 0 && anchor[0] < 0.45) gutter = "left";
      else if (charIndex === word.length - 1 && anchor[0] > 0.55) gutter = "right";
      else if (anchor[1] < 0.35) gutter = "top";
      else gutter = "bottom";

      items.push({
        key: `c${charIndex}p${partIndex}`,
        ch: p.ch,
        label: p.label || p.ch,
        kind: "part",
        charIndex,
        partIndex,
        glyph: g,
        part: p,
        anchor,
        gutter,
      });
    });
  });

  // Compute SVG leader line coordinates for each item
  const charTileW = canvasWidth / word.length;
  const canvasHeight = totalHeight;

  items.forEach((item) => {
    const charX = item.charIndex * charTileW;
    const fromX = charX + item.anchor[0] * charTileW;
    const fromY = item.anchor[1] * charHeight;

    let toX = fromX, toY = fromY;
    let labelX = fromX, labelY = fromY;

    switch (item.gutter) {
      case "left":
        toX = 0;
        toY = fromY;
        labelX = -gutterSize * 0.8;
        labelY = fromY;
        break;
      case "right":
        toX = canvasWidth;
        toY = fromY;
        labelX = canvasWidth + gutterSize * 0.8;
        labelY = fromY;
        break;
      case "top":
        toX = fromX;
        toY = 0;
        labelX = fromX;
        labelY = -gutterSize * 0.8;
        break;
      case "bottom":
        toX = fromX;
        toY = charHeight;
        labelX = fromX;
        labelY = charHeight + gutterSize * 0.5;
        break;
    }

    item.leader = [fromX, fromY, toX, toY];
    item.labelPos = [labelX, labelY];
  });

  return items;
}

interface ObserveDiagramProps {
  word: string;
  glyphs: Record<string, Glyph>;
  calm: boolean;
  variant?: "question" | "reveal" | "journal";
  className?: string;
}

/** Unified SVG canvas: ghost strokes, animated fills, textbook leader lines, and callout labels. */
export function ObserveDiagram({
  word,
  glyphs,
  calm,
  variant = "question",
  className = "",
}: ObserveDiagramProps) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const canvasRef = useRef<SVGSVGElement>(null);

  // Canvas dimensions
  const canvasWidth = useMemo(() => {
    if (variant === "journal") return 400;
    return Math.max(280, word.length * 90);
  }, [word, variant]);
  const charHeight = 120;
  const gutterSize = 60;
  const totalHeight = charHeight + gutterSize * 2;

  // Compute callout sequence synchronously for static rendering
  const items = useMemo(() => buildCalloutSequence(word, glyphs, canvasWidth, charHeight, gutterSize), [word, glyphs, canvasWidth, charHeight, gutterSize]);

  // Reset active/paused when word/glyphs change
  useEffect(() => { setActive(0); setPaused(false); }, [word, glyphs]);

  // Auto-advance timer
  useEffect(() => {
    if (calm || paused || items.length < 2) return;
    const id = setInterval(() => setActive((a) => (a + 1) % items.length), OBSERVE_STEP_MS);
    return () => clearInterval(id);
  }, [calm, paused, items.length]);

  const tap = (i: number) => {
    if (paused && active === i) { setPaused(false); return; }
    setActive(i); setPaused(true);
  };

  // Render character ghost + active strokes
  const renderCharacters = () => {
    return [...word].map((ch, charIndex) => {
      const g = glyphs[ch];
      if (!g) return null;
      const charX = charIndex * (canvasWidth / word.length);
      const charW = canvasWidth / word.length;
      const isActiveChar = items[active]?.charIndex === charIndex && items[active]?.kind === "char";

      return (
        <g key={`char-${charIndex}`} transform={`translate(${charX}, 0)`}>
          {/* Ghost outline (all strokes, muted) */}
          <svg viewBox={g.strokes.v} width={charW} height={charHeight} className="obs-char-ghost" preserveAspectRatio="xMidYMid meet">
            {g.strokes.p.map((d, i) => (
              <path key={`ghost-${i}`} d={d} stroke="currentColor" strokeWidth={g.strokes.w * 0.5} fill="none" opacity="0.15" strokeLinecap="round" strokeLinejoin="round" />
            ))}
          </svg>

          {/* Animated active strokes */}
          <svg viewBox={g.strokes.v} width={charW} height={charHeight} className="obs-char-active" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            {g.strokes.p.map((d, i) => {
              const isActiveStroke = isActiveChar && items[active]?.part?.strokes?.includes(i);
              return (
                <path
                  key={`active-${i}`}
                  d={d}
                  stroke="currentColor"
                  strokeWidth={g.strokes.w}
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength="1"
                  style={{
                    strokeDashoffset: isActiveStroke && !calm ? 1 : 0,
                    animation: isActiveStroke && !calm ? `obs-draw ${0.3}s ease-out forwards` : "none",
                    animationDelay: isActiveStroke ? `${((i * 0.9) / g.strokes.p.length).toFixed(3)}s` : "0",
                  }}
                />
              );
            })}
          </svg>
        </g>
      );
    });
  };

  // Render leader lines and labels
  const renderCallouts = () => {
    return items.map((item, i) => {
      if (!item.leader || !item.labelPos) return null;
      const on = i === active;
      const [fromX, fromY, toX, toY] = item.leader;
      const [labelX, labelY] = item.labelPos;
      const isPart = item.kind === "part";
      const isActiveFamily = !calm && !paused && isPart && items[active]?.kind === "char" && items[active].charIndex === item.charIndex;

      return (
        <g key={item.key} className={`obs-callout ${on ? "active" : ""} ${isActiveFamily ? "active-family" : ""}`}>
          {/* Leader line */}
          <path
            d={`M${fromX.toFixed(1)} ${fromY.toFixed(1)} L${toX.toFixed(1)} ${toY.toFixed(1)}`}
            stroke="currentColor"
            strokeWidth={1.5}
            fill="none"
            strokeLinecap="round"
            opacity={on || isActiveFamily ? 1 : 0.6}
          />
          {/* Endpoint dot */}
          <circle cx={toX} cy={toY} r={3} fill="currentColor" opacity={on ? 1 : 0.5} />
          {/* Label button */}
          <foreignObject x={labelX - 60} y={labelY - 14} width={120} height={28}>
            <button
              type="button"
              className={`obs-label-btn ${on ? "active" : ""} ${isActiveFamily ? "active-family" : ""}`}
              data-observe-item
              data-active={on || undefined}
              data-char-index={item.charIndex}
              data-part-index={item.partIndex}
              aria-pressed={paused && on}
              aria-label={`${item.ch}: ${item.label}${paused && on ? " (stopped, tap to go on)" : ""}`}
              onClick={() => tap(i)}
              style={{
                all: "unset",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: "44px",
                minHeight: "44px",
                padding: "2px 8px",
                borderRadius: "4px",
                background: on || isActiveFamily ? "rgba(201,154,30,0.18)" : "transparent",
                border: on || isActiveFamily ? "2px solid #c99a1e" : "2px solid transparent",
                color: "inherit",
                font: "inherit",
                fontSize: "11px",
                fontWeight: 700,
                textAlign: "center",
                whiteSpace: "nowrap",
                cursor: "pointer",
                lineHeight: "1.1",
              }}
            >
              {item.label}
            </button>
          </foreignObject>
        </g>
      );
    });
  };

  const any = [...word].some((c) => glyphs[c]);
  if (!any) {
    return (
      <div className={`obs is-fallback ${className}`} data-testid="observe-fallback" role="group" aria-label="How it is written">
        <div className="obs-row">{[...word].map((c, i) => <span key={i} className="obs-item is-char is-plain" lang="ja">{c}</span>)}</div>
        <p className="obs-note">Stroke diagrams are not available for this word yet.</p>
      </div>
    );
  }

  return (
    <div className={`obs ${calm ? "is-calm" : ""} ${paused ? "is-paused" : ""} ${variant} ${className}`} data-testid="observe-diagram" role="group" aria-label="How it is written">
      <svg
        ref={canvasRef}
        className="obs-canvas"
        width={canvasWidth}
        height={totalHeight}
        viewBox={`0 -${gutterSize} ${canvasWidth} ${totalHeight}`}
        preserveAspectRatio="xMidYMid meet"
        style={{ overflow: "visible" }}
      >
        <defs>
          <style>{`
            .obs-char-ghost { pointer-events: none; }
            .obs-char-active { pointer-events: none; }
            .obs-callout { transition: opacity 0.2s; }
            .obs-callout.active { opacity: 1; }
            .obs-callout.active-family { opacity: 1; }
            .obs-label-btn.active { background: rgba(201,154,30,0.18); border-color: #c99a1e; }
            .obs-label-btn.active-family { background: rgba(201,154,30,0.12); border-color: #c99a1e; }
            @keyframes obs-draw { to { stroke-dashoffset: 0; } }
            @keyframes obs-pulse {
              0%, 100% { transform: scale(1); box-shadow: 0 0 0 0 rgba(201,154,30,0); }
              40% { transform: scale(1.06); box-shadow: 0 0 0 3px rgba(201,154,30,0.45); }
            }
            .obs-label-btn.active { animation: obs-pulse 1.2s ease-in-out infinite; }
          `}</style>
        </defs>
        {/* Characters with ghost + active strokes */}
        <g className="obs-characters">{renderCharacters()}</g>
        {/* Leader lines and labels */}
        <g className="obs-callouts">{renderCallouts()}</g>
      </svg>
    </div>
  );
}
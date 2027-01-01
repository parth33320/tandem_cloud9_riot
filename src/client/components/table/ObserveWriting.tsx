import { useEffect, useMemo, useState } from "react";
import type { Glyph } from "../../../shared/glyphs";
import { ObserveDiagram } from "./ObserveDiagram";

/**
 * Observe: how the word is written. Unified SVG canvas with textbook callout lines.
 * Renders ghost strokes, animated ink fills, and leader lines from exact component strokes to English labels.
 */
export type ObserveItem = { key: string; ch: string; label: string; kind: "char" | "part"; glyph?: Glyph | undefined; parentIndex?: number };
export const OBSERVE_STEP_MS = 1200;

/** Legacy compatibility: characters in order, each followed by its parts. */
export function observeSequence(word: string, glyphs: Record<string, Glyph>): ObserveItem[] {
  const out: ObserveItem[] = [];
  [...word].forEach((ch, i) => {
    const g = glyphs[ch];
    out.push({ key: `c${i}`, ch, label: g?.label ?? "", kind: "char", glyph: g });
    g?.parts.forEach((p, j) => out.push({ key: `c${i}p${j}`, ch: p.ch, label: p.label, kind: "part", parentIndex: i }));
  });
  return out;
}

export function ObserveWriting({ word, glyphs, calm, className = "", variant = "question" }: { word: string; glyphs: Record<string, Glyph>; calm: boolean; className?: string; variant?: "question" | "reveal" | "journal" }) {
  return <ObserveDiagram word={word} glyphs={glyphs} calm={calm} variant={variant} className={className} />;
}

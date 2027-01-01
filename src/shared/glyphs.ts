/**
 * How a character is written: its parts (with a short English label) and its strokes in order.
 * Used by scripts/import-glyphs.ts (building the Neon `glyphs` table), the /api/glyphs endpoint and the Observe panel.
 * Sources (see NOTICE): KanjiVG (Ulrich Apel, CC BY-SA 3.0) for Japanese forms, Make Me a Hanzi (Shaunak Kishore;
 * graphics from Arphic fonts under the Arphic Public License, dictionary data LGPL) for Chinese forms and labels.
 */
/** Stroke index array (into parent character's strokes.p) and exact outer-edge anchor [x,y] in 0..1 character space. */
export type GlyphPart = {
  ch: string;
  label: string;
  /** Indices into parent character's strokes.p that belong to this component. */
  strokes?: number[] | undefined;
  /** Outer-edge contact point in normalized character coordinates (0..1) for leader-line origin. */
  anchor?: [number, number] | undefined;
};
/** strokes: v = SVG viewBox, w = stroke width in that box, p = one centerline path per stroke, in writing order. */
export type Glyph = { ch: string; label: string; parts: GlyphPart[]; strokes: { v: string; w: number; p: string[] } };

/** Common radicals and parts (including their side forms) with a plain English label. */
export const COMPONENT_INFO: Record<string, { label: string }> = Object.fromEntries(([
  ['手扌龵', 'hand'], ['水氵氺', 'water'], ['木', 'tree'], ['火灬', 'fire'], ['口', 'mouth'],
  ['人亻', 'person'], ['心忄⺗', 'heart'], ['言訁讠', 'speech'], ['糸糹纟', 'thread'], ['日', 'sun'],
  ['月', 'moon'], ['土', 'earth'], ['金釒钅', 'metal'], ['女', 'woman'], ['目', 'eye'],
  ['山', 'mountain'], ['雨', 'rain'], ['竹⺮', 'bamboo'], ['艸艹', 'grass'], ['門门', 'gate'],
  ['車车', 'cart'], ['貝贝', 'shell'], ['食飠饣', 'food'], ['足⻊', 'foot'], ['刀刂', 'knife'],
  ['力', 'power'], ['田', 'field'], ['石', 'stone'], ['虫', 'insect'], ['馬马', 'horse'],
  ['鳥鸟', 'bird'], ['宀', 'roof'], ['辵辶⻌', 'walk'], ['子', 'child'], ['大', 'big'], ['小', 'small'],
  ['阝', 'mound'], ['犭', 'dog'], ['礻示', 'spirit'], ['衤衣', 'clothing'], ['疒', 'sickness'], ['冖', 'cover'], ['罒', 'net'], ['彳', 'step'],
  ['攵攴', 'strike'], ['广', 'shelter'], ['厂', 'cliff'], ['尸', 'body'], ['王玉', 'jade'], ['禾', 'grain'], ['米', 'rice'], ['耳', 'ear'],
  ['見见', 'see'], ['頁页', 'head'], ['戈', 'spear'], ['弓', 'bow'], ['巾', 'cloth'], ['夕', 'evening'], ['气氣', 'air'], ['白', 'white'],
  // Missing 30 labels filled in:
  ['龰', 'foot / stop'], ['⻏', 'city'], ['⻖', 'hill'], ['⺤', 'cloth wrap'], ['⺍', 'second / two'],
  ['⺨', 'private'], ['戸', 'door'], ['𠂇', 'one / top'], ['𠂉', 'two / second'], ['𠂊', 'three / third'],
  ['⺕', 'walk enclosure'], ['⺷', 'reaching hand'], ['⺦', 'covering'], ['⺈', 'knife mark'], ['⻞', 'net / cover'],
  ['⺌', 'small'], ['䒑', 'fragrant herb'], ['龶', 'dragon'], ['丆', 'enter / hole'], ['マ', 'katakana ma'],
  ['斉', 'uniform'], ['尭', 'high / Yao'], ['㕣', 'ancient vessel'], ['㑒', 'sit / squat'], ['楽', 'music / joy'],
  ['亜', 'Asia / second'], ['曽', 'once / formerly'], ['𠦝', 'variant body'], ['𢦏', 'variant hand'],
] as Array<[string, string]>).flatMap(([chars, label]) => [...chars].map((c) => [c, { label }])));

const HAN = /\p{Script=Han}/u;
/** The characters a request may ask for: Han only, each once, in order, at most `max` (12). */
export function cleanGlyphChars(input: string, max = 12): string[] {
  const out: string[] = [];
  for (const c of input) if (HAN.test(c) && !out.includes(c) && out.length < max) out.push(c);
  return out;
}

/** A dictionary definition as a short label: "silk; thread; KangXi radical 120" -> "silk"; "clan, family" -> "clan". */
export function shortDefinition(def: string | undefined | null): string {
  const first = String(def ?? '').split(/[;,]/)[0]!.replace(/\([^)]*\)/g, '').replace(/^(to|a|an|the) /i, '').trim();
  return first.length > 18 ? `${first.slice(0, 17).trim()}…` : first;
}

const IDC = /[\u2FF0-\u2FFF？]/u;
/** Parts from an Ideographic Description Sequence ("⿰纟氏" -> 纟, 氏): the unique characters, operators dropped. */
export function parseIdsParts(ids: string | undefined | null): string[] {
  const out: string[] = [];
  for (const c of String(ids ?? '')) if (!IDC.test(c) && HAN.test(c) && !out.includes(c)) out.push(c);
  return out.slice(0, 4);
}

/** Make Me a Hanzi medians (y grows upward, 0..1024, baseline 900) -> screen-space centerline paths. */
export function mediansToPaths(medians: number[][][]): string[] {
  return medians.map((stroke) => stroke.map(([x, y], i) => `${i ? 'L' : 'M'}${Math.round(x!)} ${Math.round(900 - y!)}`).join(''));
}

export type KvgEntry = { paths: string[]; parts: string[]; partStrokes: Map<string, number[]> };
/** KanjiVG XML -> character -> stroke paths (in order) and its top-level parts with stroke index mapping. */
export function parseKanjiVG(xml: string): Map<string, KvgEntry> {
  const out = new Map<string, KvgEntry>();
  for (const m of xml.matchAll(/<kanji id="kvg:kanji_([0-9a-f]+)">([\s\S]*?)<\/kanji>/g)) {
    const ch = String.fromCodePoint(parseInt(m[1]!, 16));
    const body = m[2]!;
    const paths = [...body.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((p) => p[1]!.replace(/\s+/g, ' ').trim());
    // Build part -> stroke index mapping by traversing nested <g kvg:element> groups.
    const partStrokes = new Map<string, number[]>();
    let depth = 0;
    let currentPart: string | null = null;
    let pathIndex = 0;
    for (const t of body.matchAll(/<g\b([^>]*)>|<\/g>|<path\b[^>]*?\sd="([^"]+)"/g)) {
      if (t[0] === '</g>') { depth--; if (depth === 1) currentPart = null; continue; }
      if (t[0].startsWith('<path')) { if (currentPart) { const arr = partStrokes.get(currentPart) ?? []; arr.push(pathIndex); partStrokes.set(currentPart, arr); } pathIndex++; continue; }
      depth++;
      const el = /kvg:element="([^"]+)"/.exec(t[1] ?? '')?.[1];
      if (depth === 2 && el && el !== ch) { currentPart = el; if (!partStrokes.has(el)) partStrokes.set(el, []); }
    }
    // Top-level parts: the <g kvg:element> groups directly inside the character's own group.
    const parts = [...partStrokes.keys()].filter((el) => el !== ch);
    out.set(ch, { paths, parts, partStrokes });
  }
  return out;
}

export type DictEntry = { definition?: string; decomposition?: string };
/** Compute bounding box of a set of stroke paths in normalized 0..1 space. */
function computeBBox(paths: string[], indices: number[]): { minX: number; minY: number; maxX: number; maxY: number } | null {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let hasPoint = false;
  for (const idx of indices) {
    const d = paths[idx];
    if (!d) continue;
    // Simple path parser for M/L/C/Q commands to extract coordinates
    const coords = d.match(/-?\d+\.?\d*/g);
    if (!coords) continue;
    for (let i = 0; i < coords.length; i += 2) {
      const x = parseFloat(coords[i]!), y = parseFloat(coords[i + 1]!);
      if (isNaN(x) || isNaN(y)) continue;
      hasPoint = true;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!hasPoint) return null;
  return { minX, minY, maxX, maxY };
}

/** Compute outer-edge anchor point for a component's stroke bounding box. Returns [x,y] in 0..1 normalized character space. */
function computeAnchor(bbox: { minX: number; minY: number; maxX: number; maxY: number }, viewBox: string, preferDir?: 'left' | 'right' | 'top' | 'bottom'): [number, number] {
  const vb = viewBox.split(' ').map((s) => parseFloat(s) || 0);
  const vx = vb[0] ?? 0, vy = vb[1] ?? 0, vw = vb[2] ?? 109, vh = vb[3] ?? 109;
  const cx = (bbox.minX + bbox.maxX) / 2, cy = (bbox.minY + bbox.maxY) / 2;
  const nx = (cx - vx) / vw, ny = (cy - vy) / vh;
  const bw = (bbox.maxX - bbox.minX) / vw, bh = (bbox.maxY - bbox.minY) / vh;
  // Snap to outer edge based on preferred direction or component position
  if (preferDir === 'left' || (nx < 0.4 && bw < 0.5)) return [Math.max(0, nx - bw / 2), ny];
  if (preferDir === 'right' || (nx > 0.6 && bw < 0.5)) return [Math.min(1, nx + bw / 2), ny];
  if (preferDir === 'top' || (ny < 0.4 && bh < 0.5)) return [nx, Math.max(0, ny - bh / 2)];
  if (preferDir === 'bottom' || (ny > 0.6 && bh < 0.5)) return [nx, Math.min(1, ny + bh / 2)];
  // Default: center of component
  return [clamp(nx, 0, 1), clamp(ny, 0, 1)];
}

function clamp(v: number, a: number, b: number) { return Math.max(a, Math.min(b, v)); }

/** One character's glyph from the sources, or null when none of them has its strokes. */
export function buildGlyph(ch: string, kvg: Map<string, KvgEntry>, medians: Map<string, number[][][]>, dict: Map<string, DictEntry>): Glyph | null {
  const k = kvg.get(ch), md = medians.get(ch);
  if (!k?.paths.length && !md?.length) return null;
  const strokes = k?.paths.length ? { v: '0 0 109 109', w: 3.2, p: k.paths } : { v: '0 0 1024 1024', w: 36, p: mediansToPaths(md!) };
  const partChars = k?.parts.length ? k.parts : parseIdsParts(dict.get(ch)?.decomposition);
  const parts = partChars.filter((c) => c !== ch).map((c) => {
    const info = COMPONENT_INFO[c];
    let strokesIdx: number[] | undefined;
    let anchor: [number, number] | undefined;
    if (k?.partStrokes && k.partStrokes.has(c)) {
      const idx = k.partStrokes.get(c);
      if (idx) {
        strokesIdx = idx;
        const bbox = computeBBox(strokes.p, idx);
        if (bbox) {
          const vb = strokes.v.split(' ').map((s) => parseFloat(s) || 0);
          const vw = vb[2] ?? 109, vh = vb[3] ?? 109;
          const isLeft = c === '咅' || c === '尸' || (bbox.minX / vw) < 0.4;
          const isRight = c === '⻏' || c === '氏' || (bbox.maxX / vw) > 0.6;
          const isTop = c === '尸' || c === '宀' || (bbox.minY / vh) < 0.3;
          const isBottom = c === '至' || (bbox.maxY / vh) > 0.7;
          let preferDir: 'left' | 'right' | 'top' | 'bottom' | undefined;
          if (isLeft) preferDir = 'left';
          else if (isRight) preferDir = 'right';
          else if (isTop) preferDir = 'top';
          else if (isBottom) preferDir = 'bottom';
          anchor = computeAnchor(bbox, strokes.v, preferDir);
        }
      }
    }
    return { ch: c, label: info?.label ?? shortDefinition(dict.get(c)?.definition) ?? '', ...(strokesIdx ? { strokes: strokesIdx } : {}), ...(anchor ? { anchor } : {}) };
  });
  return { ch, label: shortDefinition(dict.get(ch)?.definition) || COMPONENT_INFO[ch]?.label || '', parts, strokes };
}

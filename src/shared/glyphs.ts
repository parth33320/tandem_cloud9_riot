/**
 * How a character is written: its parts (with a short English label and a drawn icon key) and its strokes in order.
 * Used by scripts/import-glyphs.ts (building the Neon `glyphs` table), the /api/glyphs endpoint and the Observe panel.
 * Sources (see NOTICE): KanjiVG (Ulrich Apel, CC BY-SA 3.0) for Japanese forms, Make Me a Hanzi (Shaunak Kishore;
 * graphics from Arphic fonts under the Arphic Public License, dictionary data LGPL) for Chinese forms and labels.
 */
export type IconKey = 'hand' | 'water' | 'tree' | 'fire' | 'mouth' | 'person' | 'heart' | 'speech' | 'thread' | 'sun' | 'moon' | 'earth'
  | 'metal' | 'woman' | 'eye' | 'mountain' | 'rain' | 'bamboo' | 'grass' | 'gate' | 'cart' | 'shell' | 'food' | 'foot' | 'knife' | 'power'
  | 'field' | 'stone' | 'insect' | 'horse' | 'bird' | 'roof' | 'walk' | 'child' | 'big' | 'small'
  | 'mound' | 'dog' | 'spirit' | 'clothing' | 'sickness' | 'cover' | 'net' | 'step' | 'strike' | 'shelter' | 'cliff' | 'body'
  | 'jade' | 'grain' | 'rice' | 'ear' | 'see' | 'head' | 'spear' | 'bow' | 'cloth' | 'evening' | 'air' | 'white'
  | 'generic';
export type GlyphPart = { ch: string; label: string; icon?: IconKey | undefined };
/** strokes: v = SVG viewBox, w = stroke width in that box, p = one centerline path per stroke, in writing order. */
export type Glyph = { ch: string; label: string; parts: GlyphPart[]; strokes: { v: string; w: number; p: string[] } };

/** Common radicals and parts (including their side forms) with a plain English label and a drawn icon. */
export const COMPONENT_INFO: Record<string, { label: string; icon?: IconKey }> = Object.fromEntries(([
  ['手扌龵', 'hand', 'hand'], ['水氵氺', 'water', 'water'], ['木', 'tree', 'tree'], ['火灬', 'fire', 'fire'], ['口', 'mouth', 'mouth'],
  ['人亻', 'person', 'person'], ['心忄⺗', 'heart', 'heart'], ['言訁讠', 'speech', 'speech'], ['糸糹纟', 'thread', 'thread'], ['日', 'sun', 'sun'],
  ['月', 'moon', 'moon'], ['土', 'earth', 'earth'], ['金釒钅', 'metal', 'metal'], ['女', 'woman', 'woman'], ['目', 'eye', 'eye'],
  ['山', 'mountain', 'mountain'], ['雨', 'rain', 'rain'], ['竹⺮', 'bamboo', 'bamboo'], ['艸艹', 'grass', 'grass'], ['門门', 'gate', 'gate'],
  ['車车', 'cart', 'cart'], ['貝贝', 'shell', 'shell'], ['食飠饣', 'food', 'food'], ['足⻊', 'foot', 'foot'], ['刀刂', 'knife', 'knife'],
  ['力', 'power', 'power'], ['田', 'field', 'field'], ['石', 'stone', 'stone'], ['虫', 'insect', 'insect'], ['馬马', 'horse', 'horse'],
  ['鳥鸟', 'bird', 'bird'], ['宀', 'roof', 'roof'], ['辵辶⻌', 'walk', 'walk'], ['子', 'child', 'child'], ['大', 'big', 'big'], ['小', 'small', 'small'],
  ['阝', 'mound', 'mound'], ['犭', 'dog', 'dog'], ['礻示', 'spirit', 'spirit'], ['衤衣', 'clothing', 'clothing'], ['疒', 'sickness', 'sickness'], ['冖', 'cover', 'cover'], ['罒', 'net', 'net'], ['彳', 'step', 'step'],
  ['攵攴', 'strike', 'strike'], ['广', 'shelter', 'shelter'], ['厂', 'cliff', 'cliff'], ['尸', 'body', 'body'], ['王玉', 'jade', 'jade'], ['禾', 'grain', 'grain'], ['米', 'rice', 'rice'], ['耳', 'ear', 'ear'],
  ['見见', 'see', 'see'], ['頁页', 'head', 'head'], ['戈', 'spear', 'spear'], ['弓', 'bow', 'bow'], ['巾', 'cloth', 'cloth'], ['夕', 'evening', 'evening'], ['气氣', 'air', 'air'], ['白', 'white', 'white'],
] as Array<[string, string, IconKey?]>).flatMap(([chars, label, icon]) => [...chars].map((c) => [c, icon ? { label, icon } : { label }])));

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

export type KvgEntry = { paths: string[]; parts: string[] };
/** KanjiVG XML -> character -> stroke paths (in order) and its top-level parts. */
export function parseKanjiVG(xml: string): Map<string, KvgEntry> {
  const out = new Map<string, KvgEntry>();
  for (const m of xml.matchAll(/<kanji id="kvg:kanji_([0-9a-f]+)">([\s\S]*?)<\/kanji>/g)) {
    const ch = String.fromCodePoint(parseInt(m[1]!, 16));
    const body = m[2]!;
    const paths = [...body.matchAll(/<path\b[^>]*?\sd="([^"]+)"/g)].map((p) => p[1]!.replace(/\s+/g, ' ').trim());
    // Top-level parts: the <g kvg:element> groups directly inside the character's own group.
    const parts: string[] = [];
    let depth = 0;
    for (const t of body.matchAll(/<g\b([^>]*)>|<\/g>/g)) {
      if (t[0] === '</g>') { depth--; continue; }
      depth++;
      const el = /kvg:element="([^"]+)"/.exec(t[1] ?? '')?.[1];
      if (depth === 2 && el && el !== ch && !parts.includes(el)) parts.push(el);
    }
    out.set(ch, { paths, parts });
  }
  return out;
}

export type DictEntry = { definition?: string; decomposition?: string };
/** One character's glyph from the sources, or null when none of them has its strokes. */
export function buildGlyph(ch: string, kvg: Map<string, KvgEntry>, medians: Map<string, number[][][]>, dict: Map<string, DictEntry>): Glyph | null {
  const k = kvg.get(ch), md = medians.get(ch);
  if (!k?.paths.length && !md?.length) return null;
  const strokes = k?.paths.length ? { v: '0 0 109 109', w: 3.2, p: k.paths } : { v: '0 0 1024 1024', w: 36, p: mediansToPaths(md!) };
  const partChars = k?.parts.length ? k.parts : parseIdsParts(dict.get(ch)?.decomposition);
  const parts = partChars.filter((c) => c !== ch).map((c) => {
    const info = COMPONENT_INFO[c];
    return { ch: c, label: info?.label ?? shortDefinition(dict.get(c)?.definition) ?? '', ...(info?.icon ? { icon: info.icon } : {}) };
  });
  return { ch, label: shortDefinition(dict.get(ch)?.definition) || COMPONENT_INFO[ch]?.label || '', parts, strokes };
}

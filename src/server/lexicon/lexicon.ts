/**
 * Open-lexicon pipeline for shared Japanese / Chinese words. Pure functions, used by scripts/import-shared-words.ts,
 * scripts/enrich-words-hints.ts, the server (words-dao) and the tests.
 *
 * Sources (both CC BY-SA 4.0, see NOTICE): JMdict by the Electronic Dictionary Research and Development Group (EDRDG),
 * and CC-CEDICT by MDBG. Words are matched when the Japanese headword is written with the same characters as the
 * Chinese word, or with their Shinjitai / Traditional / Simplified equivalents (手紙 = 手紙 / 手纸, 気候 = 氣候 / 气候).
 * No native addons: the character maps come from the dictionaries themselves plus a small built-in Shinjitai table.
 */

export type Relation = 'false_friend' | 'partial' | 'true_friend';
export type CedictEntry = { trad: string; simp: string; pinyin: string; glosses: string[] };
export type JmdictEntry = { keb: string; reading: string; tier: number; glosses: string[] };
export type SharedWord = {
  kanji: string; zh_form: string; zh_trad: string | null; norm_key: string; jp_reading: string; zh_pinyin: string;
  ja_meaning: string; zh_meaning: string; relation: Relation; freq_tier: number; exact: boolean;
};

// ---- characters ---------------------------------------------------------------------------------

/** Han characters plus the Japanese repeat marks. */
const HAN = /^[\p{Script=Han}々〆ヶ]+$/u;
export const isHanWord = (s: string) => HAN.test(s);
const HAS_CJK = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

/**
 * Shinjitai (post-1946 Japanese forms) -> Kyujitai (traditional forms), for glyphs JMdict does not list as an outdated
 * form. Only pairs where the Japanese form differs from both the Traditional and the Simplified Chinese form.
 */
const SHINJITAI: Record<string, string> = Object.fromEntries(
  ('気氣 団團 図圖 売賣 読讀 続續 楽樂 薬藥 駅驛 験驗 検檢 険險 剣劍 権權 歓歡 観觀 関關 鉄鐵 広廣 拡擴 択擇 沢澤 訳譯 釈釋 浜濱 塩鹽 県縣 児兒 ' +
    '桜櫻 営營 労勞 栄榮 単單 戦戰 弾彈 獣獸 悩惱 脳腦 歯齒 齢齡 処處 拠據 仏佛 払拂 囲圍 隠隱 応應 横橫 価價 画畫 会會 絵繪 覚覺 学學 挙擧 ' +
    '区區 駆驅 経經 軽輕 継繼 芸藝 号號 黒黑 済濟 剤劑 参參 残殘 辞辭 湿濕 実實 写寫 寿壽 収收 従從 渋澁 縦縱 焼燒 称稱 証證 乗乘 浄淨 条條 ' +
    '状狀 譲讓 触觸 寝寢 真眞 尽盡 粋粹 酔醉 数數 声聲 専專 浅淺 践踐 銭錢 潜潛 禅禪 双雙 争爭 総總 騒騷 増增 蔵藏 臓臟 属屬 体體 対對 帯帶 ' +
    '滞滯 担擔 胆膽 断斷 遅遲 昼晝 虫蟲 庁廳 聴聽 転轉 伝傳 灯燈 当當 党黨 盗盜 稲稻 徳德 独獨 届屆 廃廢 拝拜 麦麥 発發 髪髮 抜拔 変變 辺邊 ' +
    '宝寶 豊豐 毎每 万萬 満滿 黙默 与與 予豫 揺搖 様樣 来來 頼賴 乱亂 覧覽 竜龍 両兩 緑綠 涙淚 励勵 礼禮 霊靈 恋戀 炉爐 楼樓 録錄 湾灣 亜亞 ' +
    '悪惡 圧壓 為爲 円圓 奥奧 欧歐 仮假 巻卷 勧勸 帰歸 旧舊 峡峽 狭狹 恵惠 鶏鷄 撃擊 圏圈 献獻 厳嚴 効效 鉱鑛 雑雜 賛贊 舎舍 奨奬 嬢孃 斉齊 ' +
    '窃竊 摂攝 脱脫 歩步 穂穗 弥彌 誉譽 暦曆 歴歷 戻戾 併倂 瓶甁 蛍螢 巣巢 装裝 窓窗 粛肅 験驗 桟棧 蚕蠶 惨慘 糸絲 畳疊 醸釀 嘱囑 随隨 髄髓 ' +
    '枢樞 壮壯 荘莊 捜搜 挿插 即卽 堕墮 鋳鑄 鎮鎭 逓遞 闘鬥 覇霸 蛮蠻 秘祕 浜濱 塁壘 猟獵 渓溪 倹儉 恒恆 暁曉 勲勳 掲揭 研硏 穏穩 殴毆 渇渴 ' +
    '陥陷 寛寬 偽僞 戯戲 犠犧 臭臭 晩晚 侮侮 頻頻')
    .split(' ').filter((p) => [...p].length === 2 && [...p][0] !== [...p][1]).map((p) => [...p] as [string, string]),
);

/** Shinjitai -> Kyujitai pairs from JMdict entries that list an outdated-kanji (&oK;) form of the same length. */
export function mineOldForms(xml: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const kebs = [...m[1]!.matchAll(/<k_ele>([\s\S]*?)<\/k_ele>/g)].map((k) => ({ keb: /<keb>([^<]+)<\/keb>/.exec(k[1]!)?.[1] ?? '', old: /<ke_inf>&oK;<\/ke_inf>/.test(k[1]!) }));
    const modern = kebs.filter((k) => !k.old && isHanWord(k.keb));
    for (const o of kebs.filter((k) => k.old)) {
      const a = modern.find((k) => [...k.keb].length === [...o.keb].length);
      if (!a) continue;
      const ca = [...a.keb], cb = [...o.keb];
      ca.forEach((c, i) => { if (c !== cb[i] && !out[c]) out[c] = cb[i]!; });
    }
  }
  return out;
}

/**
 * The canonical (Simplified Chinese) spelling of a word written in Shinjitai, Traditional or Simplified characters.
 * Traditional -> Simplified comes from CC-CEDICT's own pairs (the most common mapping for each character).
 */
export function buildNormalizer(cedict: CedictEntry[], jmdictXml = ''): (s: string) => string {
  const votes = new Map<string, Map<string, number>>();
  for (const e of cedict) {
    const t = [...e.trad], s = [...e.simp];
    if (t.length !== s.length) continue;
    t.forEach((c, i) => { const m = votes.get(c) ?? new Map<string, number>(); m.set(s[i]!, (m.get(s[i]!) ?? 0) + 1); votes.set(c, m); });
  }
  const t2s = new Map<string, string>();
  for (const [c, m] of votes) t2s.set(c, [...m.entries()].sort((a, b) => b[1] - a[1])[0]![0]);
  // Mined old forms only for Japanese-only glyphs (気, 団...): a character CC-CEDICT already knows keeps its own mapping,
  // so a misaligned JMdict pair (丈 / 乘) can never rewrite it. The built-in table is checked by hand and always applies.
  const known = new Set<string>();
  for (const e of cedict) { for (const c of e.trad) known.add(c); for (const c of e.simp) known.add(c); }
  const mined = Object.fromEntries(Object.entries(mineOldForms(jmdictXml)).filter(([c]) => !known.has(c)));
  const kyu = { ...mined, ...SHINJITAI };
  const one = (c: string) => { const k = kyu[c]; if (k) return t2s.get(k) ?? k; return t2s.get(c) ?? c; };
  return (s: string) => [...s].map(one).join('');
}

// ---- readings -------------------------------------------------------------------------------------

const KANA: Record<string, string> = {
  あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', か: 'ka', き: 'ki', く: 'ku', け: 'ke', こ: 'ko', さ: 'sa', し: 'shi', す: 'su', せ: 'se', そ: 'so',
  た: 'ta', ち: 'chi', つ: 'tsu', て: 'te', と: 'to', な: 'na', に: 'ni', ぬ: 'nu', ね: 'ne', の: 'no', は: 'ha', ひ: 'hi', ふ: 'fu', へ: 'he', ほ: 'ho',
  ま: 'ma', み: 'mi', む: 'mu', め: 'me', も: 'mo', や: 'ya', ゆ: 'yu', よ: 'yo', ら: 'ra', り: 'ri', る: 'ru', れ: 're', ろ: 'ro', わ: 'wa', ゐ: 'i',
  ゑ: 'e', を: 'o', ん: 'n', が: 'ga', ぎ: 'gi', ぐ: 'gu', げ: 'ge', ご: 'go', ざ: 'za', じ: 'ji', ず: 'zu', ぜ: 'ze', ぞ: 'zo', だ: 'da', ぢ: 'ji',
  づ: 'zu', で: 'de', ど: 'do', ば: 'ba', び: 'bi', ぶ: 'bu', べ: 'be', ぼ: 'bo', ぱ: 'pa', ぴ: 'pi', ぷ: 'pu', ぺ: 'pe', ぽ: 'po', ゔ: 'vu',
  ぁ: 'a', ぃ: 'i', ぅ: 'u', ぇ: 'e', ぉ: 'o', ゎ: 'wa',
};
const YOON: Record<string, string> = { ゃ: 'a', ゅ: 'u', ょ: 'o' };
const MACRON: Record<string, string> = { a: 'ā', i: 'ī', u: 'ū', e: 'ē', o: 'ō' };
/** Hepburn romaji with macrons for long vowels (the style of the curated word pool: benkyō, Ōya). */
export function kanaToRomaji(kana: string): string {
  const s = [...kana].map((c) => { const cp = c.codePointAt(0)!; return cp >= 0x30a1 && cp <= 0x30f6 ? String.fromCodePoint(cp - 0x60) : c; });
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i]!, next = s[i + 1];
    if (c === 'っ') { const r = next ? KANA[next] ?? '' : ''; out += r.startsWith('ch') ? 't' : r[0] ?? ''; continue; }
    if (c === 'ー') { const v = out.slice(-1); if (MACRON[v]) out = out.slice(0, -1) + MACRON[v]; continue; }
    if (c === 'ん') { out += next && /^[aiueoy]/.test(KANA[next] ?? '') ? "n'" : 'n'; continue; }
    let r = KANA[c] ?? (/\p{Script=Han}|\s/u.test(c) ? '' : c);
    if (next && YOON[next] && r.endsWith('i')) { const base = r.slice(0, -1); r = (/(sh|ch|j)$/.test(base) ? base : `${base}y`) + YOON[next]; i++; }
    out += r;
  }
  out = out.replace(/ou/g, 'ō').replace(/oo/g, 'ō').replace(/uu/g, 'ū').replace(/aa/g, 'ā');
  return out;
}

const TONES: Record<string, string[]> = { a: ['ā', 'á', 'ǎ', 'à'], e: ['ē', 'é', 'ě', 'è'], i: ['ī', 'í', 'ǐ', 'ì'], o: ['ō', 'ó', 'ǒ', 'ò'], u: ['ū', 'ú', 'ǔ', 'ù'], ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'] };
/** CC-CEDICT numbered pinyin ("shou3 zhi3") -> tone marks, syllables joined ("shǒuzhǐ"). */
export function pinyinMarks(numbered: string): string {
  return numbered.trim().split(/\s+/).map((syl) => {
    const m = /^([a-zA-Z:]+?)([1-5])?$/.exec(syl);
    if (!m) return syl;
    let s = m[1]!.replace(/u:/g, 'ü').replace(/v/g, 'ü').toLowerCase();
    const tone = Number(m[2] ?? 5);
    if (tone >= 1 && tone <= 4) {
      const at = /[ae]/.test(s) ? s.search(/[ae]/) : s.includes('ou') ? s.indexOf('o') : (() => { let k = -1; for (let i = 0; i < s.length; i++) if ('aeiouü'.includes(s[i]!)) k = i; return k; })();
      if (at >= 0) s = s.slice(0, at) + TONES[s[at]!]![tone - 1] + s.slice(at + 1);
    }
    return s;
  }).join('');
}

// ---- parsers --------------------------------------------------------------------------------------

const NOISE_GLOSS = /^(variant of|old variant of|surname |abbr\. for|see |CL:|also written|archaic variant|Japanese variant|used in |\(old\) )/i;
/** One CC-CEDICT line, or null for comments, non-Han headwords, proper names and variant-only entries. */
export function parseCedictLine(line: string): CedictEntry | null {
  const m = /^(\S+) (\S+) \[([^\]]+)\] \/(.+)\/\s*$/.exec(line);
  if (!m) return null;
  const [, trad, simp, py, rest] = m;
  if (!isHanWord(trad!) || !isHanWord(simp!)) return null;
  // Proper nouns have capitalized pinyin (Wang2 = the surname): skip them.
  if (/^[A-Z]/.test(py!)) return null;
  // Meanings are shown to players: drop measure-word notes and any bracketed part with Chinese/Japanese characters or pinyin.
  const clean = (g: string) => g.replace(/\s*\(?CL:[^)/]*\)?/g, '').replace(/\s*\[[^\]]*\]/g, '').replace(/\s*\([^)]*[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}][^)]*\)/gu, '').replace(/\s+/g, ' ').trim();
  const glosses = rest!.split('/').map(clean).filter((g) => g && !NOISE_GLOSS.test(g) && !/[\p{Script=Han}]/u.test(g));
  if (!glosses.length) return null;
  return { trad: trad!, simp: simp!, pinyin: pinyinMarks(py!), glosses };
}
export function parseCedict(text: string): CedictEntry[] {
  const out: CedictEntry[] = [];
  for (const line of text.split(/\r?\n/)) { const e = parseCedictLine(line); if (e) out.push(e); }
  return out;
}

const decode = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
/** Priority tags -> tier: 1 common (news1, ichi1, spec1, gai1), 2 medium (news2, ichi2, spec2, gai2, nf01-48), 3 rare. */
export function freqTier(pri: string[]): number {
  if (pri.some((p) => /^(news1|ichi1|spec1|gai1)$/.test(p))) return 1;
  if (pri.some((p) => /^(news2|ichi2|spec2|gai2)$/.test(p) || (/^nf(\d\d)$/.test(p) && Number(p.slice(2)) <= 48))) return 2;
  return 3;
}
/** JMdict XML -> one entry per all-kanji headword (outdated, irregular and search-only forms are not headwords). */
export function parseJmdict(xml: string): JmdictEntry[] {
  const out: JmdictEntry[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const body = m[1]!;
    const reb = [...body.matchAll(/<r_ele>([\s\S]*?)<\/r_ele>/g)].map((r) => r[1]!).find((r) => !r.includes('<re_nokanji'));
    const reading = reb ? /<reb>([^<]+)<\/reb>/.exec(reb)?.[1] : undefined;
    if (!reading) continue;
    const glosses: string[] = [];
    for (const s of [...body.matchAll(/<sense>([\s\S]*?)<\/sense>/g)].slice(0, 3)) {
      for (const g of s[1]!.matchAll(/<gloss(?: [^>]*)?>([^<]+)<\/gloss>/g)) if (glosses.length < 6) glosses.push(decode(g[1]!).trim());
    }
    if (!glosses.length) continue;
    for (const k of body.matchAll(/<k_ele>([\s\S]*?)<\/k_ele>/g)) {
      const keb = /<keb>([^<]+)<\/keb>/.exec(k[1]!)?.[1];
      if (!keb || !isHanWord(keb) || /<ke_inf>&(oK|iK|ik|io|rK|sK);<\/ke_inf>/.test(k[1]!)) continue;
      const pri = [...k[1]!.matchAll(/<ke_pri>([^<]+)<\/ke_pri>/g)].map((p) => p[1]!);
      out.push({ keb, reading: kanaToRomaji(reading), tier: freqTier(pri), glosses });
    }
  }
  return out;
}

// ---- meanings -------------------------------------------------------------------------------------

/** Glosses joined with "; ", whole glosses only, at most `max` characters (the first is cut if it alone is longer). */
export function trimGloss(glosses: string[], max = 120): string {
  let out = '';
  for (const g of glosses.map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean)) {
    const next = out ? `${out}; ${g}` : g;
    if (next.length > max) break;
    out = next;
  }
  return out || (glosses[0] ?? '').slice(0, max);
}

const STOP = new Set(('a an the to of in on at by for from with and or as be is are one oneself one\'s sb sth someone something somebody ' +
  'etc esp e.g. i.e. it its this that thing things person people usu often also kind type way very not no do make get have take ' +
  'like used use being having into out up over off about').split(' '));
const stem = (w: string) => w.length > 5 && w.endsWith('ies') ? `${w.slice(0, -3)}y` : w.length > 4 && w.endsWith('es') && /(ss|sh|ch|x)es$/.test(w) ? w.slice(0, -2)
  : w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w.length > 5 && w.endsWith('ing') ? w.slice(0, -3) : w;
function tokens(glosses: string[]): Set<string> {
  const out = new Set<string>();
  for (const g of glosses) for (const w of g.toLowerCase().replace(/\([^)]*\)/g, ' ').split(/[^a-z']+/)) if (w.length > 1 && !STOP.has(w)) out.add(stem(w));
  return out;
}
/**
 * Deterministic baseline from the English glosses: true friends share most of their content words (or a whole gloss),
 * half friends share at least one word or word stem (news / newspaper), false friends share nothing.
 */
/** Senses marked as regional (Taiwan, non-PRC, dialect) or old are dropped when other senses remain: the game is Mainland Chinese. */
const MARKED = /\((?:non-PRC|Tw|Taiwan|HK|Cantonese|dialect|old|archaic|classical|literary|obsolete|dated)\b[^)]*\)/i;
const mainSenses = (g: string[]) => { const kept = g.filter((x) => !MARKED.test(x)); return kept.length ? kept : g; };
export function classifyRelation(jaAll: string[], zhAll: string[]): Relation {
  const ja = mainSenses(jaAll), zh = mainSenses(zhAll);
  const full = (g: string) => g.toLowerCase().replace(/\([^)]*\)/g, '').replace(/^to /, '').trim();
  const fa = new Set(ja.map(full)), fb = zh.map(full);
  const A = tokens(ja), B = tokens(zh);
  if (!A.size || !B.size) return fb.some((g) => fa.has(g)) ? 'true_friend' : 'false_friend';
  const inter = [...A].filter((w) => B.has(w)).length;
  const union = new Set([...A, ...B]).size;
  const coverage = inter / Math.min(A.size, B.size);
  if (coverage >= 0.6 || inter / union >= 0.4 || (fb.some((g) => fa.has(g)) && coverage >= 0.5)) return 'true_friend';
  if (inter > 0) return 'partial';
  const fuzzy = [...A].some((a) => a.length >= 4 && [...B].some((b) => b.length >= 4 && (a.startsWith(b) || b.startsWith(a))));
  return fuzzy ? 'partial' : 'false_friend';
}

// ---- matching -------------------------------------------------------------------------------------

/** Every JMdict headword that is also a CC-CEDICT word (same characters, or Shinjitai/Traditional/Simplified equivalents). */
export function matchShared(jm: JmdictEntry[], cedict: CedictEntry[], norm: (s: string) => string, maxLen = 8): SharedWord[] {
  const bySimp = new Map<string, CedictEntry[]>(), byTrad = new Map<string, CedictEntry[]>();
  for (const e of cedict) {
    (bySimp.get(e.simp) ?? bySimp.set(e.simp, []).get(e.simp)!).push(e);
    (byTrad.get(e.trad) ?? byTrad.set(e.trad, []).get(e.trad)!).push(e);
  }
  const best = new Map<string, SharedWord>();
  for (const j of jm) {
    const len = [...j.keb].length;
    if (len > maxLen) continue;
    // A lone character only when it is common (single obscure characters are mostly noise).
    if (len === 1 && j.tier > 1) continue;
    const key = norm(j.keb);
    const exact = [...(byTrad.get(j.keb) ?? []), ...(bySimp.get(j.keb) ?? [])];
    const cands = exact.length ? exact : (bySimp.get(key) ?? []);
    if (!cands.length) continue;
    // Prefer the Chinese entry written like the Japanese word, then the one with the most glosses.
    const c = [...cands].sort((a, b) => Number(b.trad === j.keb) - Number(a.trad === j.keb) || b.glosses.length - a.glosses.length)[0]!;
    const row: SharedWord = {
      kanji: j.keb, zh_form: c.simp, zh_trad: c.trad !== c.simp ? c.trad : null, norm_key: key,
      jp_reading: j.reading, zh_pinyin: c.pinyin, ja_meaning: trimGloss(j.glosses), zh_meaning: trimGloss(c.glosses),
      relation: classifyRelation(j.glosses, c.glosses), freq_tier: j.tier, exact: exact.length > 0,
    };
    const id = `${row.kanji}|${row.zh_form}`;
    const prev = best.get(id);
    if (!prev || row.freq_tier < prev.freq_tier) best.set(id, row);
  }
  return [...best.values()];
}

// ---- hint sentences -------------------------------------------------------------------------------

export type ClueWord = { kanji: string; zh_form: string; zh_trad?: string | null; ja_meaning: string; zh_meaning: string };
/**
 * An English fill-in-the-blank hint is usable when it is one sentence of 20-180 characters with exactly one "_____",
 * has no Chinese or Japanese characters (so it never shows the word), and does not contain a content word of the answer.
 */
export function validateClue(clue: unknown, w: ClueWord, lang: 'ja' | 'zh'): { ok: true } | { ok: false; reason: string } {
  if (typeof clue !== 'string') return { ok: false, reason: 'not text' };
  const s = clue.trim();
  const blanks = s.match(/_{5,}/g) ?? [];
  if (blanks.length !== 1) return { ok: false, reason: blanks.length ? 'more than one blank' : 'no blank' };
  if (s.length < 20) return { ok: false, reason: 'too short' };
  if (s.length > 180) return { ok: false, reason: 'too long' };
  if (HAS_CJK.test(s)) return { ok: false, reason: 'contains Chinese or Japanese characters' };
  if ((s.replace(/_{5,}/, '').match(/[.!?](\s|$)/g) ?? []).length > 1) return { ok: false, reason: 'more than one sentence' };
  const answer = tokens((lang === 'ja' ? w.ja_meaning : w.zh_meaning).split(/;\s*/));
  const words = tokens([s.replace(/_{5,}/, ' ')]);
  const leak = [...answer].find((a) => a.length >= 3 && words.has(a));
  if (leak) return { ok: false, reason: `contains the answer word "${leak}"` };
  return { ok: true };
}

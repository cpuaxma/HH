import facts from '../../facts.json';

type FactKey = 'nyfed' | 'boe' | 'fortknox';
export type NumberFormat = {divide?: number; round?: number; group?: boolean; decimals?: number};

// Arabic-Indic digit for 0-9 is U+0660 + d (kept as code points so no digit is hard-coded).
const arDigit = (d: string) => String.fromCharCode(0x0660 + Number(d));

/** Arabic-Indic digits, Arabic separators. Same rules as tools/script-lib.mjs formatNumber(). */
export const formatNumber = (n: number, {divide = 1, round, group = false}: NumberFormat = {}) => {
  let v = n / divide;
  if (round !== undefined) v = Number(v.toFixed(round));
  let [int, dec] = String(v).split('.');
  if (group) int = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const s = dec ? `${int}.${dec}` : int;
  return s.replace(/\d/g, arDigit).replace(/,/g, '٬').replace(/\./g, '٫');
};

/** Read a number from facts.json by path, e.g. "nyfed.values.bars". Throws if missing. */
export const getFact = (path: string): number => {
  const v = path.split('.').reduce<unknown>((o, k) => (o == null ? undefined : (o as Record<string, unknown>)[k]), facts);
  if (typeof v !== 'number') throw new Error(`facts.json: no number at ${path}`);
  return v;
};

/** Formatted fact, Arabic digits. */
export const fact = (path: string, fmt: NumberFormat = {group: true}) => formatNumber(getFact(path), fmt);

/** Latin digits (for the English "80 ft" depth tag). */
export const factLatin = (path: string) => String(getFact(path));

/** "Source: NY Fed, 2024" — date shown only when facts.json has one. */
export const sourceLine = (key: FactKey) => {
  const f = facts[key];
  return `Source: ${f.source_label}${f.as_of ? `, ${f.as_of}` : ''}`;
};

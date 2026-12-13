/** A piece of chat text: plain words, or a link with the address it opens. */
export type TextPart = { text: string; href?: string };

const URL_RE = /https?:\/\/[^\s)]+/g;
/** Sentence punctuation that ends a link's sentence, not the link: "…/antre." opens /antre. */
const TRAILING = /[.,;:!?'"’”]+$/;

/** Splits text into plain parts and bare https links, leaving punctuation after a link as text. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of text.matchAll(URL_RE)) {
    const start = m.index;
    const href = m[0].replace(TRAILING, "");
    if (!/^https?:\/\/[^/]/.test(href)) continue;
    if (start > last) parts.push({ text: text.slice(last, start) });
    parts.push({ text: href.replace(/^https?:\/\//, ""), href });
    last = start + href.length;
  }
  if (last < text.length) parts.push({ text: text.slice(last) });
  return parts;
}

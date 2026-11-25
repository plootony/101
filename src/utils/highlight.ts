export interface HighlightPart { text: string; match: boolean }

/** Разбивка текста на части для подсветки совпадений с поиском без v-html. */
export function highlight(text: string, search: string): HighlightPart[] {
  const needle = search.trim().toLocaleLowerCase('ru');
  if (!needle) return [{ text, match: false }];
  const parts: HighlightPart[] = [];
  const lower = text.toLocaleLowerCase('ru');
  let i = 0;
  while (i < text.length) {
    const at = lower.indexOf(needle, i);
    if (at < 0) { parts.push({ text: text.slice(i), match: false }); break; }
    if (at > i) parts.push({ text: text.slice(i, at), match: false });
    parts.push({ text: text.slice(at, at + needle.length), match: true });
    i = at + needle.length;
  }
  return parts;
}

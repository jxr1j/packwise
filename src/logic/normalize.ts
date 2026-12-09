/**
 * Namen für den Vergleich normalisieren: Gross/klein, Akzente/Umlaute, ß, Satzzeichen
 * und Mehrfach-Leerzeichen spielen keine Rolle. "T-Shirts " == "t shirts".
 */
export function normalizeName(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function sameName(a: string, b: string): boolean {
  return normalizeName(a) === normalizeName(b);
}

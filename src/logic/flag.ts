/** Länderflagge als Emoji aus ISO-3166-Code ("CH" → 🇨🇭). */
export function flagEmoji(countryCode: string | undefined | null): string {
  if (!countryCode || !/^[a-z]{2}$/i.test(countryCode)) return '';
  return String.fromCodePoint(...[...countryCode.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

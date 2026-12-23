const PLAIN_LETTERS: Record<string, string> = {
  Ə: "e", ə: "e", Ç: "c", ç: "c", Ğ: "g", ğ: "g", I: "i", ı: "i", İ: "i",
  Ö: "o", ö: "o", Ş: "s", ş: "s", Ü: "u", ü: "u", "\u0307": "",
};

function simplify(text: string): string {
  return Array.from(text, (letter) => PLAIN_LETTERS[letter] ?? letter).join("").toLowerCase();
}

/** True when every word of the query is in the texts, ignoring case and Azerbaijani letters. */
export function matchesSearch(query: string, ...texts: string[]): boolean {
  const text = simplify(texts.join(" "));
  return simplify(query).split(/[\s,]+/).every((word) => text.includes(word));
}

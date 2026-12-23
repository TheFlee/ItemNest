import { expect, test } from "vitest";
import { matchesSearch } from "./search";

const post = ["Mavi yol çantası itirildi", "Əhmədli metro"];

test.each(["", "çantası mavi", "CANTASI", "İTİRİLDİ", "itirildi ehmedli", "çantası, mavi"])(
  "finds the post for '%s'",
  (query) => expect(matchesSearch(query, ...post)).toBe(true)
);

test("needs every word to match", () => {
  expect(matchesSearch("mavi telefon", ...post)).toBe(false);
});

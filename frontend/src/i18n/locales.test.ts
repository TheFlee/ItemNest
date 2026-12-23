import { expect, test } from "vitest";
import en from "./locales/en";
import az from "./locales/az";

const sources = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.*", "!./locales/*"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const usedKeys = new Set(
  Object.values(sources).flatMap((source) =>
    [...source.matchAll(/\bt\(\s*["']([\w.]+)["']/g)].map((match) => match[1])
  )
);

function lookup(locale: object, key: string): unknown {
  return key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], locale);
}

test.each([["en", en], ["az", az]])("%s has a text for every key used in the app", (_name, locale) => {
  expect(usedKeys.size).toBeGreaterThan(100);
  const missing = [...usedKeys].filter((key) => {
    const text = lookup(locale, key) ?? lookup(locale, `${key}_other`);
    return typeof text !== "string" && !Array.isArray(text);
  });
  expect(missing).toEqual([]);
});

/** Some keys are chosen while the app runs, which the search above cannot see. */
test("both languages have the same texts", () => {
  const keys = (node: unknown, path = ""): string[] =>
    typeof node === "object" && node !== null
      ? Object.entries(node).flatMap(([key, value]) => keys(value, `${path}.${key}`))
      : [path];

  expect(keys(az).sort()).toEqual(keys(en).sort());
});

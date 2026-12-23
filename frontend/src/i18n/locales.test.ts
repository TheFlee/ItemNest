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
  expect([...usedKeys].filter((key) => typeof (lookup(locale, key) ?? lookup(locale, `${key}_other`)) !== "string")).toEqual([]);
});

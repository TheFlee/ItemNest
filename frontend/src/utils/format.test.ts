import { afterEach, expect, test, vi } from "vitest";
import i18n from "../i18n";
import { formatDate, formatDateTime, formatRelativeTime } from "./format";

afterEach(() => vi.useRealTimers());

test("dates follow the language of the page", async () => {
  await i18n.changeLanguage("en");
  expect(formatDate("2026-12-20T10:00:00Z")).toBe("20 Dec 2026");

  await i18n.changeLanguage("az");
  expect(formatDate("2026-12-20T10:00:00Z")).toBe("20 dek 2026");
});

test("recent times are written in the language of the page", async () => {
  vi.useFakeTimers({ now: new Date("2026-12-20T10:53:00Z") });

  await i18n.changeLanguage("en");
  expect(formatRelativeTime("2026-12-20T10:00:00Z")).toBe("53 minutes ago");
  expect(formatRelativeTime("2026-12-19T10:00:00Z")).toBe("yesterday");

  await i18n.changeLanguage("az");
  expect(formatRelativeTime("2026-12-20T10:00:00Z")).toBe("53 dəqiqə əvvəl");
  expect(formatRelativeTime("2026-12-19T10:00:00Z")).toBe("dünən");
  expect(formatRelativeTime("2026-12-20T10:53:00Z")).toBe("indicə");
});

// Chrome ships without Azerbaijani month names and would print "2026 M12 20".
test("Azerbaijani dates do not depend on the browser's language data", async () => {
  const native = vi.spyOn(Date.prototype, "toLocaleDateString").mockReturnValue("2026 M12 20");
  const nativeTime = vi.spyOn(Date.prototype, "toLocaleString").mockReturnValue("2026 M12 20 10:00");

  await i18n.changeLanguage("az");
  expect(formatDate("2026-12-20T10:00:00Z")).toBe("20 dek 2026");
  expect(formatDateTime("2026-12-20T10:00:00Z")).toMatch(/^20 dek 2026, \d\d:00$/);

  native.mockRestore();
  nativeTime.mockRestore();
});

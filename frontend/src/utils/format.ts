import i18n from "../i18n";

// Browsers such as Chrome ship without Azerbaijani date words, so they are listed here.
const AZ_MONTHS = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];
const AZ_UNITS = { minute: "dəqiqə", hour: "saat", day: "gün" };

function isAzerbaijani(): boolean {
  return i18n.language === "az";
}

export function formatDate(value: string): string {
  const date = new Date(value);

  return isAzerbaijani()
    ? `${date.getDate()} ${AZ_MONTHS[date.getMonth()]} ${date.getFullYear()}`
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

export function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function formatDateTime(value: string): string {
  return `${formatDate(value)}, ${formatTime(value)}`;
}

export function formatAmount(value: number): string {
  const amount = value.toLocaleString("en-GB");
  return isAzerbaijani() ? amount.replaceAll(",", " ") : amount;
}

function ago(count: number, unit: "minute" | "hour" | "day"): string {
  if (!isAzerbaijani()) {
    return count === 0 ? "just now" : new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-count, unit);
  }
  if (count === 0) return "indicə";
  if (count === 1 && unit === "day") return "dünən";
  return `${count} ${AZ_UNITS[unit]} əvvəl`;
}

/** "5 minutes ago" for the last week, the date for anything older. */
export function formatRelativeTime(value: string): string {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60_000));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 60) return ago(minutes, "minute");
  if (hours < 24) return ago(hours, "hour");
  if (days < 7) return ago(days, "day");
  return formatDate(value);
}

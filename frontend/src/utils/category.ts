import i18n from "../i18n";

const CATEGORY_ICONS: Record<string, string> = {
  wallet: "wallet-outline",
  phone: "phone-portrait-outline",
  keys: "key-outline",
  bag: "bag-handle-outline",
  documents: "document-text-outline",
  watch: "watch-outline",
  jewelry: "diamond-outline",
};

/** Built-in categories are stored in English. Ones added by admins are shown as they were written. */
export function getCategoryLabel(name: string): string {
  const key = name.trim().toLowerCase();
  return /^[a-z]+$/.test(key) ? i18n.t(`categories.${key}`, { defaultValue: name }) : name;
}

export function getCategoryIcon(name: string): string {
  return CATEGORY_ICONS[name.trim().toLowerCase()] ?? "cube-outline";
}

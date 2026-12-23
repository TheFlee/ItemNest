import { useNavigate, useParams, type NavigateOptions } from "react-router-dom";

/** Adds the language to a path. Home is "/en", without a slash at the end. */
export function withLang(lang: string, path: string): string {
  if (path === "/") return `/${lang}`;
  return `/${lang}${path.startsWith("/") ? path : `/${path}`}`;
}

export function useLangPath() {
  const { lang } = useParams<{ lang?: string }>();
  const l = lang ?? "en";
  return (path: string) => withLang(l, path);
}

export function useLangNavigate() {
  const navigate = useNavigate();
  const lp = useLangPath();
  return (path: string, options?: NavigateOptions) => navigate(lp(path), options);
}

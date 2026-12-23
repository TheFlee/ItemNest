import { useLocation } from "react-router-dom";

export interface ReturnState {
  /** Page the user wanted before login, without the language part. */
  from?: string;
}

/** Router state for a link to login, so the user comes back to the current page. */
export function useReturnState(): ReturnState {
  const { pathname, search } = useLocation();
  return { from: pathname.replace(/^\/[^/]+/, "") + search };
}

/** Where to go after login. */
export function useReturnPath(): string {
  const state = useLocation().state as ReturnState | null;
  return state?.from || "/";
}

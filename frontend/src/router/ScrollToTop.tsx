import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Starts every newly opened page at its top. Does nothing on back, forward or a language switch. */
export default function ScrollToTop() {
  const navigationType = useNavigationType();
  const page = useLocation().pathname.replace(/^\/[^/]+/, "");

  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo({ top: 0, behavior: "instant" });
    // Only a different page counts, not another action on the same one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return null;
}

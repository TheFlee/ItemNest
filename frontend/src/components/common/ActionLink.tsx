import type { ReactNode } from "react";
import { LLink } from "./LLink";

export default function ActionLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <LLink
      to={to}
      className="inline-flex shrink-0 items-center justify-center self-start rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--accent-hover)] active:scale-[0.98] sm:self-auto"
    >
      {children}
    </LLink>
  );
}

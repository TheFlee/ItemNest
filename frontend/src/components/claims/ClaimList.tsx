import { useTranslation } from "react-i18next";
import type { Claim } from "../../types/claim";
import { formatAmount } from "../../utils/format";
import { LLink } from "../common/LLink";

/** Shown to the finder on their own post. */
export default function ClaimList({ claims }: { claims: Claim[] }) {
  const { t } = useTranslation();

  return (
    <section>
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t("claim.listTitle")}</h2>
      <ul className="mt-3 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-card)]">
        {claims.map((claim) => (
          <li key={claim.id} className="px-5 py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <p className="font-semibold text-[var(--text-primary)]">{claim.claimantFullName}</p>
              <p className="text-sm text-[var(--text-secondary)]">{t(`claim.status.${claim.status}`)}</p>
            </div>
            <p className="mt-1 whitespace-pre-line text-[var(--text-primary)] [overflow-wrap:anywhere]">{claim.details}</p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-sm">
              {claim.reward && (
                <p className="font-semibold text-[var(--text-primary)]">
                  {t("claim.offers", { amount: formatAmount(claim.reward) })}
                </p>
              )}
              {claim.chatId && (
                <LLink to={`/chats/${claim.chatId}`} className="font-semibold text-[var(--accent)] hover:underline">
                  {t("claim.openChat")}
                </LLink>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

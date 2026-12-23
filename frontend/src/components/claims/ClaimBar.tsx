import { useState } from "react";
import { useTranslation } from "react-i18next";
import { answerClaim } from "../../api/claimApi";
import { ClaimStatus, type Claim } from "../../types/claim";
import { getApiErrorMessage } from "../../utils/error";
import { formatAmount } from "../../utils/format";

interface ClaimBarProps {
  claim: Claim;
  /** The person on the other side of the chat. */
  otherName: string;
  isClaimant: boolean;
  onChange: (claim: Claim) => void;
}

/** State of a claim, above the chat it started. The finder answers here and can change the answer. */
export default function ClaimBar({ claim, otherName, isClaimant, onChange }: ClaimBarProps) {
  const { t } = useTranslation();
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function answer(status: number) {
    setErrorMessage("");
    setIsSaving(true);
    try {
      onChange(await answerClaim(claim.id, status));
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-[var(--border)] px-4 py-3 sm:px-5">
      <div className="min-w-[14rem] flex-1 text-[0.9375rem] leading-normal text-[var(--text-primary)]">
        <p role="status">{t(`claim.${isClaimant ? "claimant" : "finder"}.${claim.status}`, { name: otherName })}</p>
        {claim.reward && !isClaimant && (
          <p className="font-semibold">{t("claim.offers", { amount: formatAmount(claim.reward) })}</p>
        )}
      </div>

      {!isClaimant && (
        <div className="flex gap-2">
          {claim.status !== ClaimStatus.Accepted && (
            <button
              type="button"
              onClick={() => void answer(ClaimStatus.Accepted)}
              disabled={isSaving}
              className="rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {t("claim.accept")}
            </button>
          )}
          {claim.status !== ClaimStatus.Declined && (
            <button
              type="button"
              onClick={() => void answer(ClaimStatus.Declined)}
              disabled={isSaving}
              className="rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)] disabled:opacity-60"
            >
              {t("claim.decline")}
            </button>
          )}
        </div>
      )}

      {errorMessage && <p role="alert" className="w-full text-sm text-red-700">{errorMessage}</p>}
    </div>
  );
}

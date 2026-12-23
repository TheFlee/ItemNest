import { useState } from "react";
import { useTranslation } from "react-i18next";
import { createClaim } from "../../api/claimApi";
import { useLangNavigate } from "../../hooks/useLangPath";
import { getApiErrorMessage } from "../../utils/error";
import FormInput from "../forms/FormInput";
import FormTextarea from "../forms/FormTextarea";

/** The owner of a found item tells the finder something that proves it. Opens their chat when sent. */
export default function ClaimForm({ postId }: { postId: string }) {
  const { t } = useTranslation();
  const navigate = useLangNavigate();
  const [details, setDetails] = useState("");
  const [reward, setReward] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const claim = await createClaim(postId, { details: details.trim(), reward: reward ? Number(reward) : null });
      navigate(`/chats/${claim.chatId}`);
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl bg-[var(--bg-surface)] p-5">
      <p className="font-semibold text-[var(--text-primary)]">{t("claim.formTitle")}</p>
      <FormTextarea
        label={t("claim.details")}
        value={details}
        onChange={setDetails}
        placeholder={t("claim.detailsPlaceholder")}
        hint={t("claim.detailsHint")}
        rows={3}
        required
      />
      <FormInput
        label={t("claim.reward")}
        type="number"
        min={1}
        max={100_000}
        value={reward}
        onChange={setReward}
        placeholder="50"
        hint={t("claim.rewardHint")}
      />
      {errorMessage && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="w-full rounded-xl bg-[var(--accent)] px-5 py-3 text-base font-semibold text-white hover:bg-[var(--accent-hover)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
      >
        {t(isSubmitting ? "common.submitting" : "claim.submit")}
      </button>
    </form>
  );
}

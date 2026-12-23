import { useTranslation } from "react-i18next";
import FormInput from "./FormInput";

// The API has the same limit.
const MAX_REWARD = 100_000;

interface RewardInputProps {
  value: string;
  onChange: (value: string) => void;
}

export default function RewardInput({ value, onChange }: RewardInputProps) {
  const { t } = useTranslation();

  return (
    <FormInput
      label={t("post.rewardField")}
      type="number"
      min={1}
      max={MAX_REWARD}
      value={value}
      onChange={onChange}
      placeholder="50"
      hint={t("post.rewardHint")}
    />
  );
}

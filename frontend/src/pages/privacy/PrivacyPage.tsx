import { useTranslation } from "react-i18next";
import PageHeader from "../../components/common/PageHeader";
import { formatDate } from "../../utils/format";

/** Change this together with the text. */
const UPDATED_AT = "2026-12-24";

interface Section {
  title: string;
  points: string[];
}

export default function PrivacyPage() {
  const { t } = useTranslation();
  const sections = t("privacyPage.sections", { returnObjects: true }) as Section[];

  return (
    <article className="max-w-[68ch] pb-6">
      <PageHeader title={t("privacyPage.title")} description={t("privacyPage.updated", { date: formatDate(UPDATED_AT) })} />
      {sections.map((section) => (
        <section key={section.title} className="mt-9">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">{section.title}</h2>
          <ul className="mt-2 list-disc space-y-1.5 pl-5 text-base leading-7 text-[var(--text-primary)] marker:text-[var(--text-secondary)]">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}

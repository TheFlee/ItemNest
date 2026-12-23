import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface PageProps {
  /** Translation key of the text shown in the browser tab. */
  titleKey: string;
  children: ReactNode;
}

export default function Page({ titleKey, children }: PageProps) {
  const { t } = useTranslation();

  return (
    <>
      <title>{`${t(titleKey)} | ItemNest`}</title>
      {children}
    </>
  );
}

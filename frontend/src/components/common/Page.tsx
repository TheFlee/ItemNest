import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface PageProps {
  /** Translation key of the text shown in the browser tab. */
  titleKey: string;
  /** Marks the tab, because admin pages share names with the public ones. */
  admin?: boolean;
  children: ReactNode;
}

export default function Page({ titleKey, admin, children }: PageProps) {
  const { t } = useTranslation();

  return (
    <>
      <title>{`${t(titleKey)}${admin ? ` · ${t("nav.admin")}` : ""} | ItemNest`}</title>
      {children}
    </>
  );
}

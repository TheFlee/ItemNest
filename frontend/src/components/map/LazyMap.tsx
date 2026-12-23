import { lazy, Suspense, type ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import type MapViewType from "./MapView";

function MapFailed() {
  const { t } = useTranslation();
  return <p role="alert" className="text-sm text-[var(--text-secondary)]">{t("map.failed")}</p>;
}

// A failed download must not take the whole page down with it.
const MapView = lazy(() => import("./MapView").catch(() => ({ default: MapFailed })));

type LazyMapProps = Omit<ComponentProps<typeof MapViewType>, "label">;

export default function LazyMap(props: LazyMapProps) {
  const { t } = useTranslation();

  return (
    <Suspense fallback={<div className={`rounded-xl bg-[var(--bg-surface)] ${props.className ?? "h-72"}`} />}>
      <MapView label={t("map.label")} {...props} />
    </Suspense>
  );
}

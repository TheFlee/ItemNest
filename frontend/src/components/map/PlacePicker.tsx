import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { MapPoint } from "../../types/post";
import LazyMap from "./LazyMap";

interface PlacePickerProps {
  value: MapPoint | null;
  onChange: (point: MapPoint | null) => void;
}

/** Optional point on the map, next to the written place. */
export default function PlacePicker({ value, onChange }: PlacePickerProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(value !== null);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)] hover:underline"
      >
        <ion-icon name="map-outline" style={{ fontSize: "17px" }} />
        {t("map.mark")}
      </button>
    );
  }

  return (
    <div>
      <LazyMap area={value} onPick={onChange} />
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm">
        <p className="text-[var(--text-secondary)]">{t("map.markHint")}</p>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="font-semibold text-[var(--accent)] hover:underline"
          >
            {t("map.remove")}
          </button>
        )}
      </div>
    </div>
  );
}

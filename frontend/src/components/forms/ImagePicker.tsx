import { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";

interface ImagePickerProps {
  files: File[];
  onAddFiles: (files: File[]) => void;
  onRemoveFile: (index: number) => void;
  maxFiles?: number;
  hint?: string;
}

export default function ImagePicker({
  files,
  onAddFiles,
  onRemoveFile,
  maxFiles = 5,
  hint,
}: ImagePickerProps) {
  const { t } = useTranslation();

  const previewUrls = useMemo(
    () => files.map((file) => URL.createObjectURL(file)),
    [files]
  );

  useEffect(() => {
    return () => {
      previewUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previewUrls]);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    if (!selectedFiles.length) return;
    onAddFiles(selectedFiles);
    event.target.value = "";
  }

  const atLimit = files.length >= maxFiles;

  return (
    <div>
      <p className="text-sm font-medium text-[var(--text-primary)]">{t("imagePicker.label")}</p>
      {hint && <p className="mt-0.5 text-sm text-[var(--text-secondary)]">{hint}</p>}

      <ul className="mt-3 flex flex-wrap gap-3">
        {files.map((file, index) => (
          <li key={`${file.name}-${index}`} className="relative h-24 w-32">
            <img src={previewUrls[index]} alt={file.name} className="h-full w-full rounded-xl object-cover" />
            <button
              type="button"
              onClick={() => onRemoveFile(index)}
              aria-label={`${t("imagePicker.remove")}: ${file.name}`}
              className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[var(--text-primary)] hover:text-red-700"
            >
              <ion-icon name="trash-outline" style={{ fontSize: "15px" }} />
            </button>
          </li>
        ))}

        {!atLimit && (
          <li>
            <label className="flex h-24 w-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--text-secondary)]/50 text-center text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)] has-focus-visible:outline-2 has-focus-visible:outline-[var(--accent)]">
              <ion-icon name="add-outline" style={{ fontSize: "20px" }} />
              {t("imagePicker.selectButton")}
              <input type="file" accept="image/*" multiple className="sr-only" onChange={handleFileChange} />
            </label>
          </li>
        )}
      </ul>
    </div>
  );
}

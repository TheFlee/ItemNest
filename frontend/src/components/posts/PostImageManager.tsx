import { useState } from "react";
import { useTranslation } from "react-i18next";
import { deleteImage, uploadImage } from "../../api/itemImageApi";
import type { ItemImage } from "../../types/post";
import { getApiErrorMessage } from "../../utils/error";
import { buildFileUrl } from "../../utils/api";

interface PostImageManagerProps {
  itemPostId: string;
  images: ItemImage[];
  maxImages?: number;
  onImagesChanged: (images: ItemImage[]) => void;
}

export default function PostImageManager({
  itemPostId,
  images,
  maxImages = 5,
  onImagesChanged,
}: PostImageManagerProps) {
  const { t } = useTranslation();
  const [isUploading, setIsUploading] = useState(false);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    event.target.value = "";

    if (images.length >= maxImages) {
      setErrorMessage(t("postImageManager.maxImagesError", { max: maxImages }));
      return;
    }

    setErrorMessage("");
    setIsUploading(true);

    try {
      const uploadedImage = await uploadImage(itemPostId, file);
      onImagesChanged([...images, uploadedImage]);
    } catch (error: any) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDelete(imageId: string) {
    setErrorMessage("");
    setDeletingImageId(imageId);

    try {
      await deleteImage(imageId);
      onImagesChanged(images.filter((image) => image.id !== imageId));
    } catch (error: any) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setDeletingImageId(null);
    }
  }

  const atLimit = images.length >= maxImages;

  return (
    <section>
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t("postImageManager.title")}</h2>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">
        {t("postImageManager.description", { max: maxImages })}
      </p>

      {errorMessage && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {errorMessage}
        </p>
      )}

      <ul className="mt-4 flex flex-wrap gap-3">
        {images.map((image, index) => (
          <li key={image.id} className="relative h-24 w-32">
            <img
              src={buildFileUrl(image.imageUrl)}
              alt={t("postImageManager.imageLabel", { index: index + 1 })}
              className={`h-full w-full rounded-xl object-cover ${deletingImageId === image.id ? "opacity-40" : ""}`}
            />
            <button
              type="button"
              onClick={() => void handleDelete(image.id)}
              disabled={deletingImageId !== null}
              aria-label={`${t("common.delete")}: ${t("postImageManager.imageLabel", { index: index + 1 })}`}
              className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[var(--text-primary)] hover:text-red-700 disabled:cursor-not-allowed"
            >
              <ion-icon name="trash-outline" style={{ fontSize: "15px" }} />
            </button>
          </li>
        ))}

        {!atLimit && (
          <li>
            <label className="flex h-24 w-32 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[var(--text-secondary)]/50 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)] has-focus-visible:outline-2 has-focus-visible:outline-[var(--accent)]">
              <ion-icon name="add-outline" style={{ fontSize: "20px" }} />
              {isUploading ? t("postImageManager.uploading") : t("postImageManager.uploadButton")}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={handleUpload}
                disabled={isUploading}
              />
            </label>
          </li>
        )}
      </ul>
    </section>
  );
}

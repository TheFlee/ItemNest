import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { ItemImage } from "../../types/post";
import { buildFileUrl } from "../../utils/api";

interface PostImageGalleryProps {
  title: string;
  images: ItemImage[];
}

export default function PostImageGallery({ title, images }: PostImageGalleryProps) {
  const { t } = useTranslation();
  const [selectedImageUrl, setSelectedImageUrl] = useState(images[0]?.imageUrl ?? "");
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  useEffect(() => {
    setSelectedImageUrl(images[0]?.imageUrl ?? "");
    setIsLightboxOpen(false);
  }, [images]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setIsLightboxOpen(false);
    }
    if (isLightboxOpen) {
      window.addEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "hidden";
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isLightboxOpen]);

  if (!images.length) return null;

  return (
    <>
      <div>
        <button
          type="button"
          onClick={() => setIsLightboxOpen(true)}
          aria-label={t("postImageGallery.hint")}
          className="block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-2xl bg-[var(--bg-surface)]"
        >
          <img src={buildFileUrl(selectedImageUrl)} alt={title} className="h-full w-full object-cover" />
        </button>

        {images.length > 1 && (
          <div className="mt-3 flex flex-wrap gap-3">
            {images.map((image, index) => (
              <button
                key={image.id}
                type="button"
                onClick={() => setSelectedImageUrl(image.imageUrl)}
                aria-label={t("postImageManager.imageLabel", { index: index + 1 })}
                aria-pressed={image.imageUrl === selectedImageUrl}
                className="h-16 w-20 overflow-hidden rounded-lg opacity-70 hover:opacity-100 aria-pressed:opacity-100 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-[var(--text-primary)]"
              >
                <img src={buildFileUrl(image.imageUrl)} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox */}
      {isLightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setIsLightboxOpen(false)}
        >
          <div className="relative w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setIsLightboxOpen(false)}
              aria-label={t("common.dismiss")}
              className="absolute right-0 top-0 z-10 inline-flex h-9 w-9 -translate-y-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <ion-icon name="close" style={{ fontSize: "18px" }} />
            </button>
            <div className="overflow-hidden rounded-xl bg-black">
              <img
                src={buildFileUrl(selectedImageUrl)}
                alt={title}
                className="max-h-[82vh] w-full object-contain"
              />
            </div>
            {images.length > 1 && (
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {images.map((image) => {
                  const active = image.imageUrl === selectedImageUrl;
                  return (
                    <button
                      key={image.id}
                      type="button"
                      onClick={() => setSelectedImageUrl(image.imageUrl)}
                      className={`h-14 w-14 flex-shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                        active ? "border-white opacity-100" : "border-transparent opacity-50 hover:opacity-80"
                      }`}
                    >
                      <img src={buildFileUrl(image.imageUrl)} alt="" className="h-full w-full object-cover" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

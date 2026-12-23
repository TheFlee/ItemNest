import { LLink } from "../../components/common/LLink";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { getMyFavorites, removeFavorite } from "../../api/favoriteApi";
import ActionLink from "../../components/common/ActionLink";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import PostCardSkeleton from "../../components/posts/PostCardSkeleton";
import type { FavoriteItem } from "../../types/favorite";
import { buildFileUrl } from "../../utils/api";
import { formatDateTime } from "../../utils/format";
import { getCategoryIcon, getCategoryLabel } from "../../utils/category";
import { getApiErrorMessage } from "../../utils/error";
import { useToast } from "../../context/ToastContext";

export default function FavoritesPage() {
  const { t } = useTranslation();
  const { show } = useToast();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [removingPostId, setRemovingPostId] = useState<string | null>(null);

  useEffect(() => {
    async function loadFavorites() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const data = await getMyFavorites();
        setFavorites(data);
      } catch (error: any) {
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadFavorites();
  }, []);

  async function handleRemove(itemPostId: string) {
    setErrorMessage("");
    setRemovingPostId(itemPostId);

    try {
      await removeFavorite(itemPostId);
      setFavorites((prev) => prev.filter((x) => x.itemPostId !== itemPostId));
      show(t("favoritesPage.messages.removed"), "success");
    } catch (error: any) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setRemovingPostId(null);
    }
  }

  if (isLoading) {
    return <PostCardSkeleton />;
  }

  if (errorMessage || favorites.length === 0) {
    return (
      <div className="space-y-6">
        <PageHeader title={t("favoritesPage.title")} />
        <PageState
          isLoading={false}
          errorMessage={errorMessage}
          isEmpty={!errorMessage && favorites.length === 0}
          emptyMessage={t("favoritesPage.empty")}
          action={<ActionLink to="/">{t("favoritesPage.actions.browsePosts")}</ActionLink>}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("favoritesPage.title")} />

      <section className="grid gap-4">
        {favorites.map((favorite) => (
          <article
            key={favorite.id}
            className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] shadow-sm"
          >
            <div className="flex flex-col sm:flex-row">
              {favorite.firstImageUrl && (
                <img
                  src={buildFileUrl(favorite.firstImageUrl)}
                  alt={favorite.title}
                  className="h-52 w-full shrink-0 object-cover sm:h-auto sm:w-56"
                />
              )}

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-[var(--text-primary)]">
                    {favorite.title}
                  </h2>
                  <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1.5">
                      <ion-icon name={getCategoryIcon(favorite.categoryName)} style={{ fontSize: "15px" }} />
                      {getCategoryLabel(favorite.categoryName)}
                    </span>
                    <span>{t("favoritesPage.savedAt", { date: formatDateTime(favorite.createdAt) })}</span>
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <LLink
                    to={`/posts/${favorite.itemPostSlug}`}
                    className="inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--accent-hover)]"
                  >
                    {t("favoritesPage.actions.viewPost")}
                  </LLink>

                  <button
                    type="button"
                    onClick={() => void handleRemove(favorite.itemPostId)}
                    disabled={removingPostId === favorite.itemPostId}
                    className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-[var(--bg-card)] px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {removingPostId === favorite.itemPostId
                      ? t("favoritesPage.actions.removing")
                      : t("favoritesPage.actions.removeFavorite")}
                  </button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}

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
import { formatDate } from "../../utils/format";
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

      <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {favorites.map((favorite) => (
          <li key={favorite.id} className="group relative">
            <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-[var(--bg-surface)] text-[var(--text-secondary)]">
              {favorite.firstImageUrl ? (
                <img
                  src={buildFileUrl(favorite.firstImageUrl)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-90"
                />
              ) : (
                <ion-icon name={getCategoryIcon(favorite.categoryName)} style={{ fontSize: "40px" }} />
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleRemove(favorite.itemPostId)}
              disabled={removingPostId === favorite.itemPostId}
              aria-label={`${t("favoritesPage.actions.removeFavorite")}: ${favorite.title}`}
              title={t("favoritesPage.actions.removeFavorite")}
              className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white text-[var(--accent)] hover:bg-[var(--bg-surface)] disabled:opacity-60"
            >
              <ion-icon name="heart" style={{ fontSize: "20px" }} />
            </button>

            <h2 className="mt-3 line-clamp-2 font-semibold leading-snug text-[var(--text-primary)]">
              <LLink
                to={`/posts/${favorite.itemPostSlug}`}
                className="after:absolute after:inset-0 after:rounded-2xl group-hover:underline focus-visible:shadow-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-[var(--accent)]"
              >
                {favorite.title}
              </LLink>
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{getCategoryLabel(favorite.categoryName)}</p>
            <p className="text-sm text-[var(--text-secondary)]">
              {t("favoritesPage.savedAt", { date: formatDate(favorite.createdAt) })}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

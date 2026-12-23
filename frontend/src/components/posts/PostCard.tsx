import { useTranslation } from "react-i18next";
import type { ItemPost } from "../../types/post";
import { buildFileUrl } from "../../utils/api";
import { getCategoryIcon, getCategoryLabel } from "../../utils/category";
import { formatAmount, formatDate } from "../../utils/format";
import { getPostStatusLabel, getPostTypeColor, getPostTypeLabel } from "../../utils/post";
import { LLink } from "../common/LLink";

interface PostCardProps {
  post: ItemPost;
  showOwnerActions?: boolean;
}

export default function PostCard({ post, showOwnerActions = false }: PostCardProps) {
  const { t } = useTranslation();
  const typeColor = getPostTypeColor(post.type);
  const hasPhoto = Boolean(post.primaryImageUrl);

  return (
    <article
      className={`group relative flex flex-col ${
        hasPhoto ? "" : "rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5"
      }`}
    >
      {hasPhoto ? (
        <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-[var(--bg-surface)]">
          <img
            src={buildFileUrl(post.primaryImageUrl)}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-90"
          />
        </div>
      ) : (
        <ion-icon
          name={getCategoryIcon(post.categoryName)}
          style={{ fontSize: "32px", color: "var(--text-secondary)" }}
        />
      )}

      <div className="flex flex-1 flex-col pt-3">
        <p className="flex flex-wrap items-center gap-x-2.5 text-sm text-[var(--text-secondary)]">
          <span className="font-semibold" style={{ color: typeColor }}>
            {getPostTypeLabel(post.type)}
          </span>
          {post.status !== 0 && <span>{getPostStatusLabel(post.status)}</span>}
          {post.isOwner && !showOwnerActions && <span>{t("post.myPost")}</span>}
          {post.isFavorited && (
            <ion-icon name="heart" style={{ fontSize: "15px", color: "var(--accent)" }} />
          )}
        </p>

        <h2 className="mt-1 line-clamp-2 text-base font-semibold leading-snug text-[var(--text-primary)]">
          {/* The link covers the whole card. */}
          <LLink
            to={`/posts/${post.slug}`}
            className="after:absolute after:inset-0 after:rounded-2xl group-hover:underline focus-visible:shadow-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-[var(--accent)]"
          >
            {post.title}
          </LLink>
        </h2>

        {!hasPhoto && (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--text-secondary)]">
            {post.description}
          </p>
        )}

        <p className="mt-1.5 line-clamp-1 text-sm text-[var(--text-secondary)]">{post.location}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-[var(--text-secondary)]">
          <span>{formatDate(post.eventDate)}</span>
          <span>{getCategoryLabel(post.categoryName)}</span>
        </p>
        {post.reward && post.status === 0 && (
          <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">
            {t("post.reward", { amount: formatAmount(post.reward) })}
          </p>
        )}

        {showOwnerActions && post.isOwner && (
          <LLink
            to={`/posts/${post.slug}/edit`}
            className="relative z-10 mt-3 self-start rounded-lg border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1.5 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
          >
            {t("post.edit")}
          </LLink>
        )}
      </div>
    </article>
  );
}

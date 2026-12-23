import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import type { MapPost } from "../../types/post";
import { formatAmount } from "../../utils/format";
import { getPostTypeColor, getPostTypeLabel } from "../../utils/post";
import { LLink } from "../common/LLink";
import LazyMap from "./LazyMap";
import type { MapMarker } from "./MapView";

interface PostsMapProps {
  posts: MapPost[];
  /** Including the posts that have no point. */
  totalCount: number;
}

export default function PostsMap({ posts, totalCount }: PostsMapProps) {
  const { t } = useTranslation();
  const [selectedId, setSelectedId] = useState("");

  // Rounded points often fall on the same spot, where one marker would hide the others.
  const places = useMemo(() => {
    const byPoint = new Map<string, MapPost[]>();
    for (const post of posts) {
      const point = `${post.latitude},${post.longitude}`;
      byPoint.set(point, [...(byPoint.get(point) ?? []), post]);
    }
    return byPoint;
  }, [posts]);

  const markers = useMemo<MapMarker[]>(
    () =>
      [...places].map(([id, [first, ...others]]) => ({
        id,
        latitude: first.latitude,
        longitude: first.longitude,
        title: [first, ...others].map((post) => post.title).join(", "),
        color: others.some((post) => post.type !== first.type) ? "var(--text-primary)" : getPostTypeColor(first.type),
        count: others.length + 1,
      })),
    [places]
  );

  const selected = places.get(selectedId);

  return (
    <div>
      <LazyMap markers={markers} onSelect={setSelectedId} className="h-[28rem] lg:h-[36rem]" />

      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--text-secondary)]">
        <p>{t("map.coverage", { shown: posts.length, total: totalCount })}</p>
        {[0, 1].map((type) => (
          <p key={type} className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: getPostTypeColor(type) }} />
            {getPostTypeLabel(type)}
          </p>
        ))}
      </div>

      <div aria-live="polite">
        {selected && (
          <ul className="mt-5 divide-y divide-[var(--border)] rounded-xl border border-[var(--border)] bg-[var(--bg-card)]">
            {selected.map((post) => (
              <li key={post.id}>
                <LLink to={`/posts/${post.slug}`} className="block px-5 py-4 hover:bg-[var(--bg-surface)]">
                  <span className="text-sm font-semibold" style={{ color: getPostTypeColor(post.type) }}>
                    {getPostTypeLabel(post.type)}
                  </span>
                  <span className="block font-semibold text-[var(--text-primary)]">{post.title}</span>
                  <span className="block text-sm text-[var(--text-secondary)]">{post.location}</span>
                  {post.reward && (
                    <span className="block text-sm font-semibold text-[var(--text-primary)]">
                      {t("post.reward", { amount: formatAmount(post.reward) })}
                    </span>
                  )}
                </LLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

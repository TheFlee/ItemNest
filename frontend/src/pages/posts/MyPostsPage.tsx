import { useEffect, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { getMyPosts } from "../../api/itemPostApi";
import ActionLink from "../../components/common/ActionLink";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import PostCard from "../../components/posts/PostCard";
import PostCardSkeleton from "../../components/posts/PostCardSkeleton";
import type { ItemPost } from "../../types/post";
import { getApiErrorMessage } from "../../utils/error";
import { getPostStatusLabel } from "../../utils/post";

// The position of each name is its status number in the API.
const STATUS_TABS = ["open", "returned", "closed"];

export default function MyPostsPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const routeSuccessMessage = location.state?.successMessage as string | undefined;

  const [posts, setPosts] = useState<ItemPost[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    async function loadPosts() {
      try {
        setPosts(await getMyPosts());
      } catch (error: unknown) {
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadPosts();
  }, []);

  // -1 is the "All" tab.
  const activeStatus = STATUS_TABS.indexOf(searchParams.get("status") ?? "");
  const visiblePosts = activeStatus === -1 ? posts : posts.filter((post) => post.status === activeStatus);

  const tabs = [
    { status: -1, label: t("myPostsPage.all"), count: posts.length },
    ...STATUS_TABS.map((_, status) => ({
      status,
      label: getPostStatusLabel(status),
      count: posts.filter((post) => post.status === status).length,
    })),
  ];

  function openTab(status: number) {
    setSearchParams(status === -1 ? {} : { status: STATUS_TABS[status] }, { replace: true });
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t("myPostsPage.title")} />

      {routeSuccessMessage && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {routeSuccessMessage}
        </div>
      )}

      {isLoading ? (
        <PostCardSkeleton />
      ) : errorMessage || posts.length === 0 ? (
        <PageState
          errorMessage={errorMessage}
          isEmpty
          emptyMessage={t("myPostsPage.empty")}
          action={<ActionLink to="/create-post">{t("nav.createPost")}</ActionLink>}
        />
      ) : (
        <>
          <div className="flex gap-1 overflow-x-auto border-b border-[var(--border)]">
            {tabs.map((tab) => (
              <button
                key={tab.status}
                type="button"
                aria-pressed={tab.status === activeStatus}
                onClick={() => openTab(tab.status)}
                className={[
                  "shrink-0 border-b-2 px-3 py-3 text-sm font-medium transition",
                  tab.status === activeStatus
                    ? "border-[var(--accent)] text-[var(--accent)]"
                    : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                ].join(" ")}
              >
                {tab.label} <span className="tabular-nums opacity-70">{tab.count}</span>
              </button>
            ))}
          </div>

          {visiblePosts.length === 0 ? (
            <PageState isEmpty emptyMessage={t("myPostsPage.emptyStatus")} />
          ) : (
            <section className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visiblePosts.map((post) => (
                <PostCard key={post.id} post={post} showOwnerActions />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

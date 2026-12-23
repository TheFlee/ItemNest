import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { LLink } from "../../components/common/LLink";
import { getCategories } from "../../api/categoryApi";
import {
  deleteAdminPost,
  getAdminPosts,
  updateAdminPostStatus,
} from "../../api/adminPostApi";
import Stats from "../../components/admin/Stats";
import { LIST, ROW_BUTTON, ROW_BUTTON_DANGER } from "../../components/admin/rowStyles";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import Pagination from "../../components/common/Pagination";
import FormInput from "../../components/forms/FormInput";
import FormSelect from "../../components/forms/FormSelect";
import PostCardSkeleton from "../../components/posts/PostCardSkeleton";
import type { Category } from "../../types/category";
import type { ItemPost } from "../../types/post";
import { buildFileUrl } from "../../utils/api";
import { getCategoryIcon, getCategoryLabel } from "../../utils/category";
import { getApiErrorMessage } from "../../utils/error";
import { matchesSearch } from "../../utils/search";
import { formatDate } from "../../utils/format";
import {
  getItemColorOptions,
  getPostStatusOptions,
  getPostTypeOptions,
} from "../../utils/options";
import { getPostStatusLabel, getPostTypeColor, getPostTypeLabel } from "../../utils/post";
import { useToast } from "../../context/ToastContext";

const PAGE_SIZE = 15;

const STATUS_ACTIONS = [
  { status: 0, label: "adminPages.posts.markOpen" },
  { status: 1, label: "adminPages.posts.markReturned" },
  { status: 2, label: "adminPages.posts.markClosed" },
];

export default function AdminPostsPage() {
  const { t } = useTranslation();
  const { show } = useToast();
  const [posts, setPosts] = useState<ItemPost[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [ownerSearch, setOwnerSearch] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [color, setColor] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [sortValue, setSortValue] = useState("createdAt-desc");
  const [pageNumber, setPageNumber] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [categoryErrorMessage, setCategoryErrorMessage] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const sortByOptions = useMemo(
    () => [
      { label: t("common.newest"), value: "createdAt-desc" },
      { label: t("common.oldest"), value: "createdAt-asc" },
      { label: t("common.eventDateNewest"), value: "eventDate-desc" },
      { label: t("common.eventDateOldest"), value: "eventDate-asc" },
      { label: t("common.titleAsc"), value: "title-asc" },
      { label: t("common.titleDesc"), value: "title-desc" },
      { label: t("adminPages.posts.ownerAsc"), value: "owner-asc" },
      { label: t("adminPages.posts.ownerDesc"), value: "owner-desc" },
    ],
    [t]
  );

  useEffect(() => {
    async function loadData() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const [postData, categoryData] = await Promise.all([
          getAdminPosts(),
          getCategories(),
        ]);

        setPosts(postData);
        setCategories(categoryData);
        setCategoryErrorMessage("");
      } catch (error: unknown) {
        const message = getApiErrorMessage(error);
        setErrorMessage(message);
        setCategoryErrorMessage(message);
      } finally {
        setIsLoading(false);
      }
    }

    void loadData();
  }, []);

  async function handleStatusChange(postId: string, nextStatus: number) {
    setErrorMessage("");
    setProcessingId(postId);

    try {
      const updatedPost = await updateAdminPostStatus(postId, { status: nextStatus });
      setPosts((prev) => prev.map((post) => (post.id === postId ? updatedPost : post)));
      show(t("adminPages.posts.successStatusUpdated"), "success");
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setProcessingId(null);
    }
  }

  async function handleDelete(postId: string) {
    const isConfirmed = window.confirm(t("adminPages.posts.deleteConfirm"));

    if (!isConfirmed) {
      return;
    }

    setErrorMessage("");
    setProcessingId(postId);

    try {
      await deleteAdminPost(postId);
      setPosts((prev) => prev.filter((post) => post.id !== postId));
      show(t("adminPages.posts.successDeleted"), "success");
    } catch (error: unknown) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setProcessingId(null);
    }
  }

  function handleClearFilters() {
    setSearchTerm("");
    setOwnerSearch("");
    setLocation("");
    setType("");
    setStatus("");
    setColor("");
    setCategoryId("");
    setSortValue("createdAt-desc");
    setPageNumber(1);
  }

  const filteredPosts = useMemo(() => {
    const result = posts.filter((post) => {
      const matchesText = matchesSearch(
        searchTerm, post.title, post.description, post.location, post.categoryName, getCategoryLabel(post.categoryName)
      );
      const matchesOwner = matchesSearch(ownerSearch, post.userFullName);
      const matchesLocation = matchesSearch(location, post.location);

      const matchesType = type === "" || post.type === Number(type);
      const matchesStatus = status === "" || post.status === Number(status);
      const matchesColor = color === "" || post.color === Number(color);
      const matchesCategory = categoryId === "" || post.categoryId === Number(categoryId);

      return (
        matchesText &&
        matchesOwner &&
        matchesLocation &&
        matchesType &&
        matchesStatus &&
        matchesColor &&
        matchesCategory
      );
    });

    const [sortBy, sortDirection] = sortValue.split("-");
    const direction = sortDirection === "asc" ? 1 : -1;

    result.sort((a, b) => {
      switch (sortBy) {
        case "createdAt":
          return (
            (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * direction
          );
        case "eventDate":
          return (
            (new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime()) * direction
          );
        case "title":
          return a.title.localeCompare(b.title) * direction;
        case "owner":
          return a.userFullName.localeCompare(b.userFullName) * direction;
        default:
          return 0;
      }
    });

    return result;
  }, [posts, searchTerm, ownerSearch, location, type, status, color, categoryId, sortValue]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / PAGE_SIZE));

  useEffect(() => {
    setPageNumber(1);
  }, [searchTerm, ownerSearch, location, type, status, color, categoryId, sortValue]);

  useEffect(() => {
    if (pageNumber > totalPages) {
      setPageNumber(totalPages);
    }
  }, [pageNumber, totalPages]);

  const paginatedPosts = useMemo(() => {
    const startIndex = (pageNumber - 1) * PAGE_SIZE;
    return filteredPosts.slice(startIndex, startIndex + PAGE_SIZE);
  }, [filteredPosts, pageNumber]);

  const metrics = useMemo(() => {
    return {
      total: posts.length,
      open: posts.filter((post) => post.status === 0).length,
      returned: posts.filter((post) => post.status === 1).length,
      closed: posts.filter((post) => post.status === 2).length,
    };
  }, [posts]);

  const postTypeOptions = useMemo(() => getPostTypeOptions(), [t]);
  const postStatusOptions = useMemo(() => getPostStatusOptions(), [t]);
  const itemColorOptions = useMemo(() => getItemColorOptions(), [t]);

  const categoryOptions = categories.map((category) => ({
    label: getCategoryLabel(category.name),
    value: category.id,
  }));

  if (isLoading || errorMessage || posts.length === 0) {
    return (
      <div className="space-y-4">
        <PageState
          isLoading={false}
          errorMessage={errorMessage}
          isEmpty={!isLoading && !errorMessage && posts.length === 0}
          emptyMessage={t("adminPages.posts.emptyMessage")}
        />
        {isLoading && <PostCardSkeleton />}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader title={t("adminPages.posts.title")} />

      <section>
        <Stats
          items={[
            { label: t("adminPages.posts.totalPosts"), value: metrics.total },
            { label: t("adminPages.posts.open"), value: metrics.open },
            { label: t("adminPages.posts.returned"), value: metrics.returned },
            { label: t("adminPages.posts.closed"), value: metrics.closed },
          ]}
        />

        <section className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <FormInput
              label={t("adminPages.posts.searchLabel")}
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder={t("adminPages.posts.searchPlaceholder")}
            />

            <FormInput
              label={t("adminPages.posts.ownerLabel")}
              value={ownerSearch}
              onChange={setOwnerSearch}
              placeholder={t("adminPages.posts.ownerPlaceholder")}
            />

            <FormInput
              label={t("adminPages.posts.locationLabel")}
              value={location}
              onChange={setLocation}
              placeholder={t("adminPages.posts.locationPlaceholder")}
            />

            <FormSelect
              label={t("common.type")}
              value={type}
              onChange={setType}
              options={postTypeOptions}
              placeholder={t("common.allTypes")}
            />
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <FormSelect
              label={t("common.status")}
              value={status}
              onChange={setStatus}
              options={postStatusOptions}
              placeholder={t("common.allStatuses")}
            />

            <FormSelect
              label={t("common.category")}
              value={categoryId}
              onChange={setCategoryId}
              options={categoryOptions}
              placeholder={t("common.allCategories")}
            />

            <FormSelect
              label={t("common.color")}
              value={color}
              onChange={setColor}
              options={itemColorOptions}
              placeholder={t("common.allColors")}
            />

            <FormSelect
              label={t("common.sortBy")}
              value={sortValue}
              onChange={setSortValue}
              options={sortByOptions}
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleClearFilters}
              className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
            >
              {t("adminPages.posts.clearFilters")}
            </button>

            <p className="text-sm text-[var(--text-secondary)]">
              {t("home.resultCount", { count: filteredPosts.length })}
            </p>
          </div>

          {categoryErrorMessage && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-800">
              {t("adminPages.posts.categoriesLoadFailed")}
            </div>
          )}
        </section>
      </section>

      <div className="space-y-5">
        {filteredPosts.length === 0 ? (
          <PageState
            isLoading={false}
            errorMessage=""
            isEmpty
            emptyMessage={t("adminPages.posts.noMatch")}
          />
        ) : (
          <>
            <ul className={LIST}>
              {paginatedPosts.map((post) => {
                const isProcessing = processingId === post.id;

                return (
                  <li key={post.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
                    <div className="flex h-20 w-28 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                      {post.primaryImageUrl ? (
                        <img
                          src={buildFileUrl(post.primaryImageUrl)}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ion-icon name={getCategoryIcon(post.categoryName)} style={{ fontSize: "26px" }} />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="flex gap-3 text-sm text-[var(--text-secondary)]">
                        <span className="font-semibold" style={{ color: getPostTypeColor(post.type) }}>
                          {getPostTypeLabel(post.type)}
                        </span>
                        {getPostStatusLabel(post.status)}
                      </p>
                      <h2 className="mt-0.5 font-semibold leading-snug text-[var(--text-primary)]">
                        <LLink to={`/posts/${post.slug}`} className="hover:underline">
                          {post.title}
                        </LLink>
                      </h2>
                      <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-[var(--text-secondary)]">
                        <span>{post.userFullName}</span>
                        <span>{getCategoryLabel(post.categoryName)}</span>
                        <span>{post.location}</span>
                        <span>{formatDate(post.createdAt)}</span>
                      </p>
                      <p className="mt-2 line-clamp-2 max-w-[75ch] text-sm leading-6 text-[var(--text-primary)]">
                        {post.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-2">
                        {STATUS_ACTIONS.filter((action) => action.status !== post.status).map((action) => (
                          <button
                            key={action.status}
                            type="button"
                            onClick={() => void handleStatusChange(post.id, action.status)}
                            disabled={isProcessing}
                            className={ROW_BUTTON}
                          >
                            {t(action.label)}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => void handleDelete(post.id)}
                          disabled={isProcessing}
                          className={ROW_BUTTON_DANGER}
                        >
                          {t("adminPages.posts.deletePost")}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <Pagination
              pageNumber={pageNumber}
              totalPages={totalPages}
              onPageChange={setPageNumber}
            />
          </>
        )}
      </div>
    </div>
  );
}

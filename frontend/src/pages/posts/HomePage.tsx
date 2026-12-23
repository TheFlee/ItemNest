import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { LLink } from "../../components/common/LLink";
import { getCategories } from "../../api/categoryApi";
import { getMapPosts, getPosts } from "../../api/itemPostApi";
import ActionLink from "../../components/common/ActionLink";
import PageState from "../../components/common/PageState";
import PhotoCredit from "../../components/common/PhotoCredit";
import Pagination from "../../components/common/Pagination";
import PostsMap from "../../components/map/PostsMap";
import PostCard from "../../components/posts/PostCard";
import PostCardSkeleton from "../../components/posts/PostCardSkeleton";
import { useAuth } from "../../context/AuthContext";
import type { Category } from "../../types/category";
import type { ItemPost, MapPost, PostFilterParams } from "../../types/post";
import { getCategoryIcon, getCategoryLabel } from "../../utils/category";
import { getApiErrorMessage } from "../../utils/error";

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsedValue = Number(value);
  return Number.isNaN(parsedValue) ? undefined : parsedValue;
}

function createFilterState(searchParams: URLSearchParams, canManageStatuses: boolean) {
  return {
    searchTerm: searchParams.get("search") ?? "",
    location: searchParams.get("location") ?? "",
    type: parseOptionalNumber(searchParams.get("type")),
    status: canManageStatuses ? parseOptionalNumber(searchParams.get("status")) : undefined,
    color: parseOptionalNumber(searchParams.get("color")),
    hasReward: searchParams.has("reward") || undefined,
    categoryId: parseOptionalNumber(searchParams.get("categoryId")),
    sortValue: searchParams.get("sort") ?? "createdAt-desc",
  };
}

export default function HomePage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const isAdmin = user?.roles.includes("Admin") ?? false;

  const initialFilters = useMemo(
    () => createFilterState(searchParams, isAdmin),
    [searchParams, isAdmin]
  );

  const isMap = searchParams.get("view") === "map";

  const [posts, setPosts] = useState<ItemPost[]>([]);
  const [mapPosts, setMapPosts] = useState<MapPost[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [pageNumber, setPageNumber] = useState(
    Math.max(1, parseOptionalNumber(searchParams.get("page")) ?? 1)
  );
  const [pageSize] = useState(12);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [categoryErrorMessage, setCategoryErrorMessage] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [moreFiltersOpen, setMoreFiltersOpen] = useState(false);
  const resultsRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setFilters(createFilterState(searchParams, isAdmin));
    setPageNumber(Math.max(1, parseOptionalNumber(searchParams.get("page")) ?? 1));
  }, [searchParams, isAdmin]);

  useEffect(() => {
    async function loadCategories() {
      try {
        const response = await getCategories();
        setCategories(response);
        setCategoryErrorMessage("");
      } catch (error: any) {
        setCategoryErrorMessage(getApiErrorMessage(error));
      }
    }

    void loadCategories();
  }, []);

  useEffect(() => {
    let isCurrent = true;

    async function loadPosts() {
      setIsLoading(true);
      setErrorMessage("");

      try {
        const [sortBy, sortDirection] = filters.sortValue.split("-");

        const params: PostFilterParams = {
          pageNumber,
          pageSize,
          searchTerm: filters.searchTerm || undefined,
          location: filters.location || undefined,
          type: filters.type,
          status: isAdmin ? filters.status : undefined,
          color: filters.color,
          hasReward: filters.hasReward,
          categoryId: filters.categoryId,
          sortBy,
          sortDirection,
        };

        const [response, found] = await Promise.all([getPosts(params), isMap ? getMapPosts(params) : []]);
        if (!isCurrent) return;

        setMapPosts(found);

        setPosts(response.items);
        setTotalPages(response.totalPages);
        setTotalCount(response.totalCount);
      } catch (error: any) {
        if (isCurrent) setErrorMessage(getApiErrorMessage(error));
      } finally {
        if (isCurrent) {
          setIsLoading(false);
          setHasLoaded(true);
        }
      }
    }

    void loadPosts();

    return () => {
      isCurrent = false;
    };
  }, [filters, isAdmin, isMap, pageNumber, pageSize]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  function showResults() {
    resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function changeFilters(update: (current: typeof filters) => typeof filters) {
    setFilters(update);
    setPageNumber(1);
  }

  function updateSearchParams(nextFilters: typeof filters, nextPageNumber = 1, nextIsMap = isMap) {
    const nextParams = new URLSearchParams(nextIsMap ? { view: "map" } : undefined);

    if (nextFilters.searchTerm) {
      nextParams.set("search", nextFilters.searchTerm);
    }

    if (nextFilters.location) {
      nextParams.set("location", nextFilters.location);
    }

    if (typeof nextFilters.type === "number") {
      nextParams.set("type", String(nextFilters.type));
    }

    if (isAdmin && typeof nextFilters.status === "number") {
      nextParams.set("status", String(nextFilters.status));
    }

    if (typeof nextFilters.color === "number") {
      nextParams.set("color", String(nextFilters.color));
    }

    if (nextFilters.hasReward) {
      nextParams.set("reward", "1");
    }

    if (typeof nextFilters.categoryId === "number") {
      nextParams.set("categoryId", String(nextFilters.categoryId));
    }

    if (nextFilters.sortValue !== "createdAt-desc") {
      nextParams.set("sort", nextFilters.sortValue);
    }

    if (nextPageNumber > 1) {
      nextParams.set("page", String(nextPageNumber));
    }

    setSearchParams(nextParams, { replace: true });
  }

  function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateSearchParams(filters, 1);
    showResults();
  }

  function chooseFilter(choice: Partial<typeof filters>) {
    updateSearchParams({ ...filters, ...choice });
  }

  function handleClearFilters() {
    const clearedFilters = {
      searchTerm: "",
      location: "",
      type: undefined,
      status: undefined,
      color: undefined,
      hasReward: undefined,
      categoryId: undefined,
      sortValue: "createdAt-desc",
    };

    setFilters(clearedFilters);
    setSearchParams(new URLSearchParams(isMap ? { view: "map" } : undefined), { replace: true });
  }

  function handlePageChange(nextPage: number) {
    setPageNumber(nextPage);
    updateSearchParams(filters, nextPage);
    showResults();
  }

  const postTypeOptions = [
    { label: t("post.lost"), value: 0 },
    { label: t("post.found"), value: 1 },
  ];

  const postStatusOptions = [
    { label: t("post.open"), value: 0 },
    { label: t("post.returned"), value: 1 },
    { label: t("post.closed"), value: 2 },
  ];

  const itemColorOptions = [
    { label: t("common.unknown"), value: 0 },
    { label: t("post.black"), value: 1 },
    { label: t("post.white"), value: 2 },
    { label: t("post.gray"), value: 3 },
    { label: t("post.blue"), value: 4 },
    { label: t("post.red"), value: 5 },
    { label: t("post.green"), value: 6 },
    { label: t("post.yellow"), value: 7 },
    { label: t("post.brown"), value: 8 },
    { label: t("post.pink"), value: 9 },
    { label: t("post.purple"), value: 10 },
    { label: t("post.orange"), value: 11 },
    { label: t("post.silver"), value: 12 },
    { label: t("post.gold"), value: 13 },
  ];

  const sortByOptions = [
    { label: t("common.newest"), value: "createdAt-desc" },
    { label: t("common.oldest"), value: "createdAt-asc" },
    { label: t("common.eventDateNewest"), value: "eventDate-desc" },
    { label: t("common.eventDateOldest"), value: "eventDate-asc" },
    { label: t("common.titleAsc"), value: "title-asc" },
    { label: t("common.titleDesc"), value: "title-desc" },
  ];

  const isFiltered =
    Boolean(filters.searchTerm) ||
    Boolean(filters.location) ||
    typeof filters.type === "number" ||
    (isAdmin && typeof filters.status === "number") ||
    typeof filters.color === "number" ||
    Boolean(filters.hasReward) ||
    typeof filters.categoryId === "number";

  // Filters are useless on a site that has no posts at all.
  const showFilters = isFiltered || (hasLoaded && (totalCount > 0 || Boolean(errorMessage)));

  const searchForm = (
    <form
      role="search"
      onSubmit={handleApplyFilters}
      className={`flex items-center gap-2 rounded-xl bg-white p-1.5 pl-4 ${
        user ? "border border-[var(--border)] focus-within:border-[var(--text-primary)]" : ""
      }`}
    >
      <ion-icon name="search-outline" style={{ fontSize: "20px", color: "var(--text-secondary)", flexShrink: 0 }} />
      <input
        type="search"
        value={filters.searchTerm}
        onChange={(event) => {
          const searchTerm = event.target.value;
          changeFilters((c) => ({ ...c, searchTerm }));
        }}
        aria-label={t("common.search")}
        placeholder={t("home.searchPlaceholder")}
        className="min-w-0 flex-1 bg-transparent py-2.5 text-base text-[var(--text-primary)] outline-none placeholder:text-[var(--text-secondary)] focus-visible:shadow-none"
      />
      <button
        type="submit"
        className="shrink-0 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--accent-hover)]"
      >
        {t("common.search")}
      </button>
    </form>
  );

  const postButton =
    "inline-flex items-center rounded-xl border border-white/60 px-5 py-3 text-sm font-semibold text-white hover:bg-white hover:text-[var(--text-primary)]";

  return (
    <div>
      <meta name="description" content={t("home.hero.subtitle")} />

      {user ? (
        <section className="space-y-4">
          <h1
            className="text-3xl font-bold tracking-tight text-[var(--text-primary)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t("nav.browse")}
          </h1>
          {searchForm}
        </section>
      ) : (
        /* Edge to edge, outside the page column. */
        <section className="relative -mt-6 ml-[calc(50%-50vw)] w-screen bg-[#1c1a17]">
          <img
            src="/old-city.webp"
            alt=""
            fetchPriority="high"
            className="absolute inset-0 h-full w-full object-cover object-[52%_18%] lg:object-[50%_18%]"
          />
          <div className="absolute inset-0 bg-[linear-gradient(0deg,rgba(28,26,23,0.75),rgba(28,26,23,0.55))] lg:bg-[linear-gradient(0deg,rgba(28,26,23,0.6)_0%,transparent_22%),linear-gradient(90deg,rgba(28,26,23,0.92)_0%,rgba(28,26,23,0.8)_36%,transparent_68%)]" />
          <div className="relative mx-auto flex min-h-[32rem] w-full max-w-[88rem] flex-col justify-between px-4 pb-5 pt-16 sm:px-6 lg:min-h-[38rem] lg:px-8 lg:pt-28">
            <div className="max-w-2xl">
              <h1
                className="whitespace-pre-line text-[2.6rem] font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {t("authLayout.headline")}
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-white/90 sm:text-lg">{t("home.hero.subtitle")}</p>
              <div className="mt-8">{searchForm}</div>
              <div className="mt-4 flex flex-wrap gap-3">
                <LLink to="/create-post?type=lost" className={postButton}>{t("home.hero.ctaLost")}</LLink>
                <LLink to="/create-post?type=found" className={postButton}>{t("home.hero.ctaFound")}</LLink>
              </div>
            </div>
            <div className="mt-12 lg:self-end">
              <PhotoCredit
                place={t("home.hero.place")}
                author="Matti Blume"
                page="https://commons.wikimedia.org/wiki/File:Icheri_Sheher,_Baku_(P1090263).jpg"
              />
            </div>
          </div>
        </section>
      )}

      <section ref={resultsRef} className={`scroll-mt-4 ${user ? "mt-8" : "mt-12"}`}>
        {showFilters && (
          <div className="mb-8">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
              <h2
                className="text-3xl font-bold tracking-tight text-[var(--text-primary)]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {isFiltered ? t("home.resultCount", { count: totalCount }) : t("home.latest")}
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateSearchParams(filters, 1, !isMap)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--border)] bg-white px-3.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--text-secondary)]"
                >
                  <ion-icon name={isMap ? "grid-outline" : "map-outline"} style={{ fontSize: "17px" }} />
                  {t(isMap ? "map.showList" : "map.show")}
                </button>
                {!isMap && (
                  <FilterSelect
                    label={t("common.sortBy")}
                    value={filters.sortValue}
                    onChange={(value) => chooseFilter({ sortValue: value })}
                    options={sortByOptions}
                  />
                )}
              </div>
            </div>

            {/* Categories */}
            <div className="mt-6 flex gap-1 overflow-x-auto overflow-y-hidden border-b [scrollbar-width:none] border-[var(--border)]">
              {[{ id: undefined, name: "" }, ...categories].map(({ id, name }) => {
                const isChosen = filters.categoryId === id;
                return (
                  <button
                    key={id ?? "all"}
                    type="button"
                    aria-pressed={isChosen}
                    onClick={() => chooseFilter({ categoryId: id })}
                    className={`flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-2 text-sm font-medium first:pl-0 ${
                      isChosen
                        ? "border-[var(--text-primary)] text-[var(--text-primary)]"
                        : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {name && <ion-icon name={getCategoryIcon(name)} style={{ fontSize: "18px" }} />}
                    {name ? getCategoryLabel(name) : t("common.allCategories")}
                  </button>
                );
              })}
            </div>
            {categoryErrorMessage && (
              <p className="mt-3 text-sm text-[var(--destructive)]">{t("home.categoriesLoadFailed")}</p>
            )}

            <button
              type="button"
              aria-expanded={moreFiltersOpen}
              onClick={() => setMoreFiltersOpen((open) => !open)}
              className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] sm:hidden"
            >
              <ion-icon name="options-outline" style={{ fontSize: "17px" }} />
              {t("common.filters")}
            </button>

            <form
              onSubmit={handleApplyFilters}
              className={`mt-4 flex-wrap items-center gap-2 sm:flex ${moreFiltersOpen ? "flex" : "hidden"}`}
            >
              <input
                value={filters.location}
                onChange={(event) => {
                  const location = event.target.value;
                  changeFilters((c) => ({ ...c, location }));
                }}
                aria-label={t("common.location")}
                placeholder={t("home.locationPlaceholder")}
                className="h-10 w-full rounded-lg border border-[var(--border)] bg-white px-3.5 text-sm outline-none placeholder:text-[var(--text-secondary)] focus:border-[var(--text-primary)] sm:w-60"
              />
              <FilterSelect
                label={t("common.type")}
                value={filters.type ?? ""}
                onChange={(value) => {
                  const type = parseOptionalNumber(value);
                  // Found posts never have a reward.
                  chooseFilter({ type, hasReward: type === 1 ? undefined : filters.hasReward });
                }}
                options={postTypeOptions}
                placeholder={t("common.allTypes")}
              />
              <FilterSelect
                label={t("common.color")}
                value={filters.color ?? ""}
                onChange={(value) => chooseFilter({ color: parseOptionalNumber(value) })}
                options={itemColorOptions}
                placeholder={t("common.allColors")}
              />
              <button
                type="button"
                aria-pressed={Boolean(filters.hasReward)}
                onClick={() =>
                  chooseFilter({
                    hasReward: filters.hasReward ? undefined : true,
                    type: filters.type === 1 ? undefined : filters.type,
                  })
                }
                className={`h-10 rounded-lg border bg-white px-3.5 text-sm text-[var(--text-primary)] hover:border-[var(--text-secondary)] ${
                  filters.hasReward ? "border-[var(--text-primary)] font-semibold" : "border-[var(--border)]"
                }`}
              >
                {t("common.withReward")}
              </button>
              {isAdmin && (
                <FilterSelect
                  label={t("common.status")}
                  value={filters.status ?? ""}
                  onChange={(value) => chooseFilter({ status: parseOptionalNumber(value) })}
                  options={postStatusOptions}
                  placeholder={t("common.allStatuses")}
                />
              )}
              {isFiltered && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="h-10 rounded-lg px-3 text-sm font-semibold text-[var(--accent)] hover:underline"
                >
                  {t("common.clearFilters")}
                </button>
              )}
            </form>
          </div>
        )}

        {isLoading ? (
          <PostCardSkeleton />
        ) : errorMessage ? (
          <PageState errorMessage={errorMessage} />
        ) : posts.length === 0 ? (
          <div className="py-10">
            <h2
              className="text-3xl font-bold tracking-tight text-[var(--text-primary)]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {isFiltered ? t("home.noFilteredResults") : t("home.noPosts")}
            </h2>
            <p className="mt-3 max-w-xl text-base leading-7 text-[var(--text-secondary)]">
              {isFiltered ? t("home.noFilteredResultsHint") : t("home.noPostsHint")}
            </p>
            <div className="mt-6">
              <ActionLink to="/create-post">{t("nav.createPost")}</ActionLink>
            </div>
          </div>
        ) : isMap ? (
          <PostsMap posts={mapPosts} totalCount={totalCount} />
        ) : (
          <>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {posts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
            <Pagination pageNumber={pageNumber} totalPages={totalPages} onPageChange={handlePageChange} />
          </>
        )}
      </section>
    </div>
  );
}

interface FilterSelectProps {
  label: string;
  value: string | number;
  onChange: (value: string) => void;
  options: { label: string; value: string | number }[];
  placeholder?: string;
}

function FilterSelect({ label, value, onChange, options, placeholder }: FilterSelectProps) {
  const isChosen = Boolean(placeholder) && value !== "";

  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`select h-10 rounded-lg border bg-white pl-3.5 text-sm text-[var(--text-primary)] outline-none hover:border-[var(--text-secondary)] ${
        isChosen ? "border-[var(--text-primary)] font-semibold" : "border-[var(--border)]"
      }`}
    >
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>{option.label}</option>
      ))}
    </select>
  );
}

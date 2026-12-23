import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useParams } from "react-router-dom";
import { LLink } from "../../components/common/LLink";
import { useLangNavigate } from "../../hooks/useLangPath";
import { useReturnState } from "../../hooks/useReturnPath";
import { getPostClaims } from "../../api/claimApi";
import { getOrCreateChat, getUserChats } from "../../api/chatApi";
import { addFavorite, removeFavorite } from "../../api/favoriteApi";
import { deletePost, getPostBySlug, getPostMatches, updatePost } from "../../api/itemPostApi";
import { createReport } from "../../api/reportApi";
import { getCategoryIcon, getCategoryLabel } from "../../utils/category";
import ClaimForm from "../../components/claims/ClaimForm";
import ClaimList from "../../components/claims/ClaimList";
import PageState from "../../components/common/PageState";
import FormSelect from "../../components/forms/FormSelect";
import FormTextarea from "../../components/forms/FormTextarea";
import LazyMap from "../../components/map/LazyMap";
import PostImageGallery from "../../components/posts/PostImageGallery";
import PostImageManager from "../../components/posts/PostImageManager";
import { useAuth } from "../../context/AuthContext";
import type { ChatItem } from "../../types/chat";
import type { Claim } from "../../types/claim";
import type { ItemPost, MatchedItemPost, UpdatePostRequest } from "../../types/post";
import { buildFileUrl } from "../../utils/api";
import { getApiErrorMessage } from "../../utils/error";
import { formatAmount, formatDate, formatRelativeTime } from "../../utils/format";
import { getReportReasonOptions } from "../../utils/options";
import {
  getItemColorLabel,
  getItemColorSwatch,
  getPostStatusLabel,
  getPostTypeColor,
  getPostTypeLabel,
} from "../../utils/post";

interface LocationState {
  warningMessage?: string;
  successMessage?: string;
}

export default function PostDetailsPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const location = useLocation();
  const langNavigate = useLangNavigate();
  const returnState = useReturnState();
  const routeState = (location.state ?? {}) as LocationState;
  const { isAuthenticated } = useAuth();

  const [post, setPost] = useState<ItemPost | null>(null);
  const [matches, setMatches] = useState<MatchedItemPost[]>([]);
  const [claims, setClaims] = useState<Claim[]>([]);
  const [claimFormPostId, setClaimFormPostId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMatchesLoading, setIsMatchesLoading] = useState(false);
  const [isFavoriteSubmitting, setIsFavoriteSubmitting] = useState(false);
  const [isChatStarting, setIsChatStarting] = useState(false);
  const [isReportSubmitting, setIsReportSubmitting] = useState(false);
  const [statusSubmittingTo, setStatusSubmittingTo] = useState<number | null>(null);
  /** Set while the owner of a lost item says which of these people brought it back. */
  const [helpers, setHelpers] = useState<ChatItem[] | null>(null);
  const [helperId, setHelperId] = useState("");
  const [isDeletingPost, setIsDeletingPost] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [reportReason, setReportReason] = useState<number>(1);
  const [reportDescription, setReportDescription] = useState("");
  const [showReportForm, setShowReportForm] = useState(false);

  const reportReasonOptions = useMemo(() => getReportReasonOptions(), [t]);

  useEffect(() => {
    async function loadPost() {
      if (!slug) { setErrorMessage(t("postDetails.errors.postIdMissing")); setIsLoading(false); return; }
      setIsLoading(true); setErrorMessage(""); setSuccessMessage("");
      try { setPost(await getPostBySlug(slug)); }
      catch (error: any) { setErrorMessage(getApiErrorMessage(error)); }
      finally { setIsLoading(false); }
    }
    void loadPost();
  }, [slug, t]);

  useEffect(() => {
    async function loadMatches() {
      if (!post?.id) { setMatches([]); return; }
      setIsMatchesLoading(true);
      try { setMatches(await getPostMatches(post.id)); }
      catch { setMatches([]); }
      finally { setIsMatchesLoading(false); }
    }
    void loadMatches();
  }, [post?.id]);

  const claimablePostId = isAuthenticated && post?.type === 1 ? post.id : undefined;

  useEffect(() => {
    let isCurrent = true;
    setClaims([]);
    if (claimablePostId) {
      getPostClaims(claimablePostId)
        .then((loaded) => { if (isCurrent) setClaims(loaded); })
        .catch(() => {});
    }
    return () => { isCurrent = false; };
  }, [claimablePostId]);

  function handleImagesChanged(updatedImages: ItemPost["images"]) {
    setPost((prev) => prev ? { ...prev, images: updatedImages, primaryImageUrl: updatedImages[0]?.imageUrl ?? "" } : prev);
  }

  function buildUpdateRequest(nextStatus: number): UpdatePostRequest | null {
    if (!post) return null;
    return { title: post.title, description: post.description, color: post.color, location: post.location, latitude: post.latitude, longitude: post.longitude, eventDate: post.eventDate, categoryId: post.categoryId, reward: post.reward, status: nextStatus };
  }

  async function handleFavoriteToggle() {
    if (!post || !isAuthenticated || post.isOwner) return;
    setErrorMessage(""); setSuccessMessage(""); setIsFavoriteSubmitting(true);
    try {
      if (post.isFavorited) {
        await removeFavorite(post.id);
        setPost((prev) => prev ? { ...prev, isFavorited: false } : prev);
        setSuccessMessage(t("postDetails.messages.removedFromFavorites"));
      } else {
        await addFavorite(post.id);
        setPost((prev) => prev ? { ...prev, isFavorited: true } : prev);
        setSuccessMessage(t("postDetails.messages.addedToFavorites"));
      }
    } catch (error: any) { setErrorMessage(getApiErrorMessage(error)); }
    finally { setIsFavoriteSubmitting(false); }
  }

  async function handleChat() {
    if (!post) return;
    setErrorMessage(""); setIsChatStarting(true);
    try {
      const chat = await getOrCreateChat(post.id);
      langNavigate(`/chats/${chat.id}`);
    } catch (error: any) { setErrorMessage(getApiErrorMessage(error)); }
    finally { setIsChatStarting(false); }
  }

  async function handleSubmitReport() {
    if (!post) return;
    setErrorMessage(""); setSuccessMessage(""); setIsReportSubmitting(true);
    try {
      await createReport({ itemPostId: post.id, reason: reportReason, description: reportDescription.trim() });
      setReportDescription(""); setReportReason(1); setShowReportForm(false);
      setSuccessMessage(t("postDetails.messages.reportSubmitted"));
    } catch (error: any) { setErrorMessage(getApiErrorMessage(error)); }
    finally { setIsReportSubmitting(false); }
  }

  async function handleMarkReturned() {
    if (!post) return;
    if (post.type === 0) {
      setStatusSubmittingTo(1);
      const chats = await getUserChats().catch(() => []);
      setStatusSubmittingTo(null);
      const people = chats.filter((chat) => chat.itemPostId === post.id);
      if (people.length > 0) { setHelpers(people); return; }
    }
    if (window.confirm(t("postDetails.confirmations.markReturned"))) await saveStatus(1);
  }

  async function handleClosePost() {
    if (window.confirm(t("postDetails.confirmations.closePost"))) await saveStatus(2);
  }

  async function saveStatus(nextStatus: number, returnedByUserId?: string) {
    if (!post || !post.isOwner) return;
    const request = buildUpdateRequest(nextStatus);
    if (!request) return;
    setErrorMessage(""); setSuccessMessage(""); setStatusSubmittingTo(nextStatus);
    try {
      setPost(await updatePost(post.id, { ...request, returnedByUserId }));
      setHelpers(null);
      setSuccessMessage(nextStatus === 1 ? t("postDetails.messages.markedReturned") : t("postDetails.messages.closed"));
    } catch (error: any) { setErrorMessage(getApiErrorMessage(error)); }
    finally { setStatusSubmittingTo(null); }
  }

  async function handleDeletePost() {
    if (!post || !post.isOwner) return;
    if (!window.confirm(t("postDetails.confirmations.deletePost"))) return;
    setErrorMessage(""); setSuccessMessage(""); setIsDeletingPost(true);
    try {
      await deletePost(post.id);
      langNavigate("/my-posts", { replace: true, state: { successMessage: t("postDetails.messages.deleted") } });
    } catch (error: any) { setErrorMessage(getApiErrorMessage(error)); setIsDeletingPost(false); }
  }

  if (isLoading || !post) {
    return (
      <PageState
        isLoading={isLoading}
        errorMessage={errorMessage}
        isEmpty={!isLoading && !errorMessage && !post}
        emptyMessage={t("postDetails.empty.postNotFound")}
      />
    );
  }

  const isLost = post.type === 0;
  const myClaim = post.isOwner ? undefined : claims[0];
  const canClaim = !isLost && post.status === 0 && !myClaim;
  const showClaimForm = claimFormPostId === post.id;
  const hasPhotos = post.images.length > 0;
  const swatch = getItemColorSwatch(post.color);
  const isOwnerBusy = statusSubmittingTo !== null || isDeletingPost;
  const metaDescription = post.description.slice(0, 160);
  const notice = successMessage || routeState.successMessage;

  const primaryButton =
    "flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-base font-semibold text-white hover:bg-[var(--accent-hover)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60";
  const secondaryButton =
    "flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-5 py-3 text-base font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface)] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60";
  const textButton =
    "text-sm font-medium text-[var(--text-secondary)] underline-offset-4 hover:text-[var(--text-primary)] hover:underline disabled:opacity-60";

  const facts = [
    { label: t("postDetails.fields.location"), value: post.location },
    {
      label: t(isLost ? "postDetails.fields.dateLost" : "postDetails.fields.dateFound"),
      value: formatDate(post.eventDate),
    },
    { label: t("postDetails.fields.category"), value: getCategoryLabel(post.categoryName) },
    {
      label: t("postDetails.fields.color"),
      value: (
        <span className="inline-flex items-center gap-2">
          {swatch && (
            <span
              className="h-3.5 w-3.5 rounded-full border border-black/15"
              style={{ backgroundColor: swatch }}
            />
          )}
          {getItemColorLabel(post.color)}
        </span>
      ),
    },
  ];

  return (
    <div className="pb-6">
      <title>{`${post.title} | ItemNest`}</title>
      <meta name="description" content={metaDescription} />
      <link rel="canonical" href={window.location.href} />

      <LLink
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ion-icon name="arrow-back-outline" style={{ fontSize: "16px" }} />
        {t("postDetails.backToPosts")}
      </LLink>

      {routeState.warningMessage && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {routeState.warningMessage}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {notice}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </p>
      )}

      <div
        className={`mt-5 grid grid-cols-1 gap-8 ${
          hasPhotos ? "lg:grid-cols-[minmax(0,1fr)_24rem] lg:grid-rows-[auto_1fr] lg:gap-x-14" : "mx-auto max-w-2xl"
        }`}
      >
        {hasPhotos && <PostImageGallery title={post.title} images={post.images} />}

        <div className={hasPhotos ? "lg:col-start-2 lg:row-span-2 lg:row-start-1" : ""}>
          <div className={hasPhotos ? "lg:sticky lg:top-6" : ""}>
            <p className="flex items-center gap-3 text-base">
              <span className="font-semibold" style={{ color: getPostTypeColor(post.type) }}>
                {getPostTypeLabel(post.type)}
              </span>
              <span className="text-[var(--text-secondary)]">{getPostStatusLabel(post.status)}</span>
            </p>

            <h1
              className="mt-2 text-[1.75rem] font-bold leading-tight text-balance text-[var(--text-primary)] sm:text-[2rem]"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {post.title}
            </h1>

            {post.reward && post.status === 0 && (
              <p className="mt-3 text-xl font-semibold text-[var(--text-primary)]">
                {t("post.reward", { amount: formatAmount(post.reward) })}
              </p>
            )}

            <dl className="mt-6 space-y-3 text-[0.9375rem]">
              {facts.map((fact) => (
                <div key={fact.label} className="grid grid-cols-[8.5rem_1fr] gap-4">
                  <dt className="text-[var(--text-secondary)]">{fact.label}</dt>
                  <dd className="font-medium text-[var(--text-primary)]">{fact.value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-7 border-t border-[var(--border)] pt-6">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--bg-surface)] text-base font-semibold text-[var(--text-primary)]"
                >
                  {post.userFullName.charAt(0)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-[var(--text-primary)]">
                    {post.isOwner ? t("postDetails.badges.myPost") : post.userFullName}
                  </p>
                  <p className="text-sm text-[var(--text-secondary)]">
                    {t("postDetails.posted", { time: formatRelativeTime(post.createdAt) })}
                  </p>
                  {post.userReturnedCount > 0 && (
                    <p className="text-sm font-semibold text-[var(--success)]">
                      {t("postDetails.returned.count", { count: post.userReturnedCount })}
                    </p>
                  )}
                </div>
              </div>

              {post.isOwner && (
                <div className="mt-5 space-y-3">
                  {helpers && (
                    <form
                      className="space-y-4 rounded-xl bg-[var(--bg-surface)] p-5"
                      onSubmit={(event) => {
                        event.preventDefault();
                        void saveStatus(1, helperId || undefined);
                      }}
                    >
                      <FormSelect
                        label={t("postDetails.returned.question")}
                        hint={t("postDetails.returned.hint")}
                        value={helperId}
                        onChange={setHelperId}
                        placeholder={t("postDetails.returned.nobody")}
                        options={helpers.map((chat) => ({ label: chat.otherUserFullName, value: chat.otherUserId }))}
                      />
                      <button type="submit" disabled={isOwnerBusy} className={primaryButton}>
                        {t(statusSubmittingTo === 1 ? "common.saving" : "common.save")}
                      </button>
                      <button type="button" onClick={() => setHelpers(null)} className={secondaryButton}>
                        {t("common.cancel")}
                      </button>
                    </form>
                  )}
                  {post.status !== 1 && !helpers && (
                    <button
                      type="button"
                      onClick={() => void handleMarkReturned()}
                      disabled={isOwnerBusy}
                      className={primaryButton}
                    >
                      {statusSubmittingTo === 1 ? t("common.saving") : t("postDetails.actions.markAsReturned")}
                    </button>
                  )}
                  <LLink to={`/posts/${post.slug}/edit`} className={secondaryButton}>
                    {t("postDetails.actions.editPost")}
                  </LLink>
                  <div className="flex justify-center gap-6 pt-1">
                    {post.status !== 2 && (
                      <button
                        type="button"
                        onClick={() => void handleClosePost()}
                        disabled={isOwnerBusy}
                        className={textButton}
                      >
                        {statusSubmittingTo === 2 ? t("common.saving") : t("postDetails.actions.closePost")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeletePost()}
                      disabled={isOwnerBusy}
                      className="text-sm font-medium text-red-700 underline-offset-4 hover:underline disabled:opacity-60"
                    >
                      {isDeletingPost ? t("common.deleting") : t("postDetails.actions.deletePost")}
                    </button>
                  </div>
                </div>
              )}

              {isAuthenticated && !post.isOwner && (
                <div className="mt-5 space-y-3">
                  {canClaim && !showClaimForm && (
                    <button type="button" onClick={() => setClaimFormPostId(post.id)} className={primaryButton}>
                      {t("claim.action")}
                    </button>
                  )}
                  {canClaim && showClaimForm && <ClaimForm postId={post.id} />}
                  {myClaim && (
                    <p className="text-[0.9375rem] leading-normal text-[var(--text-primary)]">
                      {t(`claim.claimant.${myClaim.status}`, { name: post.userFullName })}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleChat()}
                    disabled={isChatStarting}
                    className={canClaim ? secondaryButton : primaryButton}
                  >
                    {t(isChatStarting ? "common.loading" : myClaim ? "claim.openChat" : canClaim ? "claim.message" : "chat.startChat")}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleFavoriteToggle()}
                    disabled={isFavoriteSubmitting}
                    className={secondaryButton}
                  >
                    <ion-icon
                      name={post.isFavorited ? "heart" : "heart-outline"}
                      style={{ fontSize: "19px", color: post.isFavorited ? "var(--accent)" : undefined }}
                    />
                    {isFavoriteSubmitting
                      ? t("common.saving")
                      : t(post.isFavorited ? "postDetails.actions.removeFavorite" : "postDetails.actions.addToFavorites")}
                  </button>
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      aria-expanded={showReportForm}
                      onClick={() => setShowReportForm((shown) => !shown)}
                      className={textButton}
                    >
                      {showReportForm ? t("postDetails.actions.closeReportForm") : t("postDetails.actions.reportPost")}
                    </button>
                  </div>
                </div>
              )}

              {!isAuthenticated && (
                <LLink to="/login" state={returnState} className={`mt-5 ${primaryButton}`}>
                  {t(canClaim ? "claim.login" : "postDetails.actions.loginToContact")}
                </LLink>
              )}

              {showReportForm && (
                <form
                  className="mt-4 space-y-4 rounded-xl bg-[var(--bg-surface)] p-5"
                  onSubmit={(event) => {
                    event.preventDefault();
                    void handleSubmitReport();
                  }}
                >
                  <FormSelect
                    label={t("postDetails.reportForm.reasonLabel")}
                    value={reportReason}
                    onChange={(value) => setReportReason(Number(value))}
                    options={reportReasonOptions}
                  />
                  <FormTextarea
                    label={t("postDetails.reportForm.descriptionLabel")}
                    value={reportDescription}
                    onChange={setReportDescription}
                    placeholder={t("postDetails.reportForm.descriptionPlaceholder")}
                    rows={3}
                  />
                  <button type="submit" disabled={isReportSubmitting} className={secondaryButton}>
                    {isReportSubmitting ? t("common.submitting") : t("postDetails.reportForm.submit")}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-10">
          <section>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t("postDetails.descriptionTitle")}</h2>
            <p className="mt-2 max-w-[65ch] whitespace-pre-line text-base leading-7 text-[var(--text-primary)]">
              {post.description}
            </p>
          </section>

          {post.isOwner && claims.length > 0 && <ClaimList claims={claims} />}

          {post.latitude !== null && post.longitude !== null && (
            <section>
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t("map.area")}</h2>
              <LazyMap area={{ latitude: post.latitude, longitude: post.longitude }} className="mt-3 h-72" />
            </section>
          )}

          {post.isOwner && (
            <PostImageManager itemPostId={post.id} images={post.images} onImagesChanged={handleImagesChanged} />
          )}
        </div>
      </div>

      {(post.isOwner || matches.length > 0) && (
        <section className="mt-14 border-t border-[var(--border)] pt-10">
          <h2
            className="text-2xl font-bold text-[var(--text-primary)]"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {t(isLost ? "postDetails.matches.titleFound" : "postDetails.matches.titleLost")}
          </h2>

          {isMatchesLoading || matches.length === 0 ? (
            <p className="mt-3 text-[var(--text-secondary)]">
              {t(isMatchesLoading ? "postDetails.matches.loading" : "postDetails.matches.empty")}
            </p>
          ) : (
            <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {matches.map((match) => (
                <li key={match.id}>
                  <LLink to={`/posts/${match.slug}`} className="group block rounded-2xl">
                    <span className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                      {match.images.length > 0 ? (
                        <img
                          src={buildFileUrl(match.images[0].imageUrl)}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover transition-opacity duration-200 group-hover:opacity-90"
                        />
                      ) : (
                        <ion-icon name={getCategoryIcon(match.categoryName)} style={{ fontSize: "36px" }} />
                      )}
                    </span>
                    <span className="mt-3 block text-sm font-semibold text-[var(--success)]">
                      {t("postDetails.matches.scoreText", { score: Math.round(match.matchScore) })}
                    </span>
                    <span className="mt-1 line-clamp-2 font-semibold leading-snug text-[var(--text-primary)] group-hover:underline">
                      {match.title}
                    </span>
                    <span className="mt-1.5 block text-sm text-[var(--text-secondary)]">{match.location}</span>
                    <span className="block text-sm text-[var(--text-secondary)]">{formatDate(match.eventDate)}</span>
                    {match.reward && (
                      <span className="mt-1.5 block text-sm font-semibold text-[var(--text-primary)]">
                        {t("post.reward", { amount: formatAmount(match.reward) })}
                      </span>
                    )}
                  </LLink>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

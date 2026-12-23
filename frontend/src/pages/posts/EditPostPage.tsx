import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router-dom";
import { getCategories } from "../../api/categoryApi";
import { getPostBySlug, updatePost } from "../../api/itemPostApi";
import { getCategoryLabel } from "../../utils/category";
import PageHeader from "../../components/common/PageHeader";
import PageState from "../../components/common/PageState";
import FormInput from "../../components/forms/FormInput";
import RewardInput from "../../components/forms/RewardInput";
import FormSelect from "../../components/forms/FormSelect";
import FormTextarea from "../../components/forms/FormTextarea";
import PlacePicker from "../../components/map/PlacePicker";
import type { Category } from "../../types/category";
import type { MapPoint, UpdatePostRequest } from "../../types/post";
import { getApiErrorMessage } from "../../utils/error";
import { getItemColorOptions, getPostStatusOptions } from "../../utils/options";
import { useToast } from "../../context/ToastContext";
import { useLangNavigate } from "../../hooks/useLangPath";
import { LLink } from "../../components/common/LLink";

interface EditPostFormState {
  title: string;
  description: string;
  color: string;
  location: string;
  eventDate: string;
  categoryId: string;
  status: string;
  reward: string;
}

const STATUS_HINTS = [
  "editPostPage.statusGuidance.openDesc",
  "editPostPage.statusGuidance.returnedDesc",
  "editPostPage.statusGuidance.closedDesc",
];

function toDateTimeLocalValue(value: string): string {
  const date = new Date(value);
  const timezoneOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

export default function EditPostPage() {
  const { t } = useTranslation();
  const { slug } = useParams();
  const [postId, setPostId] = useState<string>("");
  const [isLost, setIsLost] = useState(false);
  const navigate = useLangNavigate();
  const { show } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [point, setPoint] = useState<MapPoint | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const [form, setForm] = useState<EditPostFormState>({
    title: "",
    description: "",
    color: "",
    location: "",
    eventDate: "",
    categoryId: "",
    status: "",
    reward: "",
  });

  useEffect(() => {
    async function loadData() {
      if (!slug) {
        setErrorMessage(t("postDetails.errors.postIdMissing"));
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage("");

      try {
        const [post, categoryData] = await Promise.all([getPostBySlug(slug), getCategories()]);

        if (!post.isOwner) {
          setErrorMessage(t("postDetails.errors.postIdMissing"));
          setIsLoading(false);
          return;
        }

        setPostId(post.id);
        setIsLost(post.type === 0);
        setCategories(categoryData);
        setPoint(
          post.latitude !== null && post.longitude !== null
            ? { latitude: post.latitude, longitude: post.longitude }
            : null
        );
        setForm({
          title: post.title,
          description: post.description,
          color: String(post.color),
          location: post.location,
          eventDate: toDateTimeLocalValue(post.eventDate),
          categoryId: String(post.categoryId),
          status: String(post.status),
          reward: post.reward ? String(post.reward) : "",
        });
      } catch (error: any) {
        setErrorMessage(getApiErrorMessage(error));
      } finally {
        setIsLoading(false);
      }
    }

    void loadData();
  }, [slug]);

  const postStatusOptions = useMemo(() => getPostStatusOptions(), [t]);
  const itemColorOptions = useMemo(() => getItemColorOptions(), [t]);

  const categoryOptions = useMemo(
    () =>
      categories.map((category) => ({
        label: getCategoryLabel(category.name),
        value: category.id,
      })),
    [categories, t]
  );

  function updateField<K extends keyof EditPostFormState>(
    key: K,
    value: EditPostFormState[K]
  ) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage("");

    if (!postId) {
      setErrorMessage(t("postDetails.errors.postIdMissing"));
      return;
    }

    if (!form.title.trim()) {
      setErrorMessage(t("editPostPage.form.titleRequired"));
      return;
    }

    if (!form.description.trim()) {
      setErrorMessage(t("editPostPage.form.descriptionRequired"));
      return;
    }

    if (form.color === "") {
      setErrorMessage(t("editPostPage.form.colorRequired"));
      return;
    }

    if (!form.location.trim()) {
      setErrorMessage(t("editPostPage.form.locationRequired"));
      return;
    }

    if (!form.eventDate) {
      setErrorMessage(t("editPostPage.form.eventDateRequired"));
      return;
    }

    if (form.categoryId === "") {
      setErrorMessage(t("editPostPage.form.categoryRequired"));
      return;
    }

    if (form.status === "") {
      setErrorMessage(t("editPostPage.form.statusRequired"));
      return;
    }

    setIsSubmitting(true);

    try {
      const request: UpdatePostRequest = {
        title: form.title.trim(),
        description: form.description.trim(),
        color: Number(form.color),
        location: form.location.trim(),
        latitude: point?.latitude ?? null,
        longitude: point?.longitude ?? null,
        eventDate: new Date(form.eventDate).toISOString(),
        categoryId: Number(form.categoryId),
        status: Number(form.status),
        reward: isLost && form.reward ? Number(form.reward) : null,
      };

      const updatedPost = await updatePost(postId, request);

      show(t("editPostPage.successMessage"), "success");
      navigate(`/posts/${updatedPost.slug}`, { replace: true });
    } catch (error: any) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading || !postId) {
    return <PageState isLoading={isLoading} errorMessage={errorMessage} isEmpty={false} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <LLink
        to={`/posts/${slug ?? ""}`}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ion-icon name="arrow-back-outline" style={{ fontSize: "16px" }} />
        {t("editPostPage.backToPost")}
      </LLink>

      <PageHeader title={t("editPostPage.title")} />

      <form onSubmit={handleSubmit}>
        <section className="rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] p-5 sm:p-8">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <FormInput
                label={t("editPostPage.form.title")}
                value={form.title}
                onChange={(value) => updateField("title", value)}
                placeholder={t("editPostPage.form.titlePlaceholder")}
                required
                icon="create-outline"
              />
            </div>

            <div className="md:col-span-2">
              <FormTextarea
                label={t("editPostPage.form.description")}
                value={form.description}
                onChange={(value) => updateField("description", value)}
                placeholder={t("editPostPage.form.descriptionPlaceholder")}
                required
                rows={6}
              />
            </div>

            <FormSelect
              label={t("editPostPage.form.color")}
              value={form.color}
              onChange={(value) => updateField("color", value)}
              options={itemColorOptions}
              placeholder={t("common.chooseColor")}
              required
            />

            <FormSelect
              label={t("editPostPage.form.status")}
              value={form.status}
              onChange={(value) => updateField("status", value)}
              options={postStatusOptions}
              placeholder={t("common.allStatuses")}
              required
              hint={form.status === "" ? undefined : t(STATUS_HINTS[Number(form.status)])}
            />

            <div className="md:col-span-2">
              <FormInput
                label={t("editPostPage.form.location")}
                value={form.location}
                onChange={(value) => updateField("location", value)}
                placeholder={t("editPostPage.form.locationPlaceholder")}
                required
                icon="location-outline"
              />
              <div className="mt-3">
                <PlacePicker value={point} onChange={setPoint} />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-[var(--text-primary)]">
                {t("editPostPage.form.eventDate")}
              </label>
              <input
                type="datetime-local"
                value={form.eventDate}
                onChange={(e) => updateField("eventDate", e.target.value)}
                required
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
              />
            </div>

            <FormSelect
              label={t("editPostPage.form.category")}
              value={form.categoryId}
              onChange={(value) => updateField("categoryId", value)}
              options={categoryOptions}
              placeholder={t("common.chooseCategory")}
              required
            />

            {isLost && (
              <RewardInput value={form.reward} onChange={(value) => updateField("reward", value)} />
            )}
          </div>

          {errorMessage && (
            <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3 border-t border-[var(--border)] pt-6">
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center justify-center rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? t("editPostPage.submitting") : t("editPostPage.submit")}
            </button>

            <LLink
              to={`/posts/${slug ?? ""}`}
              className="inline-flex items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-card)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--border)] hover:bg-[var(--bg-surface)]"
            >
              {t("editPostPage.cancel")}
            </LLink>
          </div>
        </section>
      </form>
    </div>
  );
}

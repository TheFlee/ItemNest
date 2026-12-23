import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import PostDetailsPage from "./PostDetailsPage";

vi.mock("../../api/itemPostApi", () => ({
  getPostBySlug: vi.fn(async () => ({
    id: "1", slug: "lost-wallet", title: "Lost wallet", description: "Black leather", type: 0, status: 0, color: 1,
    location: "Baku", eventDate: "2026-12-20T10:00:00Z", createdAt: "2026-12-20T10:00:00Z", categoryId: 1,
    categoryName: "Wallet", userFullName: "Test User", images: [], isOwner: false, isFavorited: false,
  })),
  getPostMatches: vi.fn(async () => []),
}));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ isAuthenticated: false }) }));
vi.mock("react-i18next", () => {
  const t = (key: string) => key;
  return {
    useTranslation: () => ({ t, i18n: { language: "en" } }),
    initReactI18next: { type: "3rdParty", init: () => {} },
  };
});

afterEach(cleanup);

function openPost() {
  render(
    <MemoryRouter initialEntries={["/en/posts/lost-wallet"]}>
      <Routes>
        <Route path="/:lang/posts/:slug" element={<PostDetailsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

test("the browser tab shows the post title", async () => {
  openPost();

  await waitFor(() => expect(document.title).toBe("Lost wallet | ItemNest"));
});

test("a post without photos has no empty photo area", async () => {
  openPost();

  expect(await screen.findByRole("heading", { name: "Lost wallet" })).not.toBeNull();
  expect(screen.queryByText("postImageGallery.noImages")).toBeNull();
});

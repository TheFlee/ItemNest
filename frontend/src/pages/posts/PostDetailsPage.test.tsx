import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { getPostMatches, updatePost } from "../../api/itemPostApi";
import PostDetailsPage from "./PostDetailsPage";

let signedIn = false;
let isOwner = false;

vi.mock("../../api/itemPostApi", () => ({
  getPostBySlug: vi.fn(async () => ({
    id: "1", slug: "lost-wallet", title: "Lost wallet", description: "Black leather", type: 0, status: 0, color: 1,
    location: "Baku", eventDate: "2026-12-20T10:00:00Z", createdAt: "2026-12-20T10:00:00Z", categoryId: 1,
    categoryName: "Wallet", userFullName: "Test User", images: [], isOwner, isFavorited: false, reward: 50,
  })),
  getPostMatches: vi.fn(async () => []),
  updatePost: vi.fn(() => new Promise(() => {})),
}));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ isAuthenticated: signedIn }) }));
vi.mock("react-i18next", () => {
  const t = (key: string) => key;
  return {
    useTranslation: () => ({ t, i18n: { language: "en" } }),
    initReactI18next: { type: "3rdParty", init: () => {} },
  };
});

afterEach(() => {
  cleanup();
  signedIn = false;
  isOwner = false;
});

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
  expect(screen.queryByRole("button", { name: "postImageGallery.hint" })).toBeNull();
});

test("the date is labelled by what happened to the item", async () => {
  openPost();

  expect(await screen.findByText("postDetails.fields.dateLost")).not.toBeNull();
});

test("a visitor sees posts that may match, with their reward", async () => {
  vi.mocked(getPostMatches).mockResolvedValueOnce([
    {
      id: "2", slug: "found-wallet", title: "Found wallet", description: "", location: "Baku", reward: 80,
      eventDate: "2026-12-20T10:00:00Z", categoryId: 1, categoryName: "Wallet", matchScore: 85, matchReasons: [],
      images: [],
    },
  ]);
  openPost();

  expect(await screen.findByRole("heading", { name: "postDetails.matches.titleFound" })).not.toBeNull();
  const match = screen.getByRole("link", { name: /Found wallet/ });
  expect(match.getAttribute("href")).toBe("/en/posts/found-wallet");
  expect(match.textContent).toContain("post.reward");
});

test("a visitor sees no empty matches section", async () => {
  openPost();

  await waitFor(() => expect(getPostMatches).toHaveBeenCalled());
  expect(screen.queryByRole("heading", { name: "postDetails.matches.titleFound" })).toBeNull();
});

test("the owner is told when nothing matches yet", async () => {
  isOwner = true;
  openPost();

  expect(await screen.findByText("postDetails.matches.empty")).not.toBeNull();
});

test("a lost item shows its reward", async () => {
  openPost();

  expect(await screen.findByText("post.reward")).not.toBeNull();
});

test("marking a post as returned keeps its reward", async () => {
  vi.stubGlobal("confirm", () => true);
  isOwner = true;
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "postDetails.actions.markAsReturned" }));

  expect(updatePost).toHaveBeenCalledWith("1", expect.objectContaining({ status: 1, reward: 50 }));
});

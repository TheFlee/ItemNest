import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import { getUserChats } from "../../api/chatApi";
import { getPostClaims } from "../../api/claimApi";
import { getPostMatches, updatePost } from "../../api/itemPostApi";
import PostDetailsPage from "./PostDetailsPage";

let signedIn = false;
let isOwner = false;
let type = 0;
let returnedCount = 0;

const claim = {
  id: "c1", itemPostId: "1", chatId: "chat1", claimantId: "u2", claimantFullName: "Aylin",
  details: "A dog photo inside", reward: null, status: 0, createdAt: "2026-12-20T10:00:00Z",
};

vi.mock("../../components/map/LazyMap", () => ({ default: ({ area }: { area: object }) => <p>{JSON.stringify(area)}</p> }));
vi.mock("../../api/chatApi", () => ({ getUserChats: vi.fn(async () => []) }));
vi.mock("../../api/claimApi", () => ({ getPostClaims: vi.fn(async () => []) }));

vi.mock("../../api/itemPostApi", () => ({
  getPostBySlug: vi.fn(async () => ({
    id: "1", slug: "lost-wallet", title: "Lost wallet", description: "Black leather", type, status: 0, color: 1,
    location: "Baku", eventDate: "2026-12-20T10:00:00Z", createdAt: "2026-12-20T10:00:00Z", categoryId: 1,
    categoryName: "Wallet", userFullName: "Test User", images: [], isOwner, isFavorited: false, reward: 50,
    latitude: 40.4, longitude: 49.8,
    userReturnedCount: returnedCount,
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
  type = 0;
  returnedCount = 0;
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
      eventDate: "2026-12-20T10:00:00Z", categoryId: 1, categoryName: "Wallet", matchScore: 85,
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

test("a marked place is shown on the map", async () => {
  openPost();

  expect(await screen.findByText('{"latitude":40.4,"longitude":49.8}')).not.toBeNull();
});

test("marking a post as returned keeps its reward and place", async () => {
  vi.stubGlobal("confirm", () => true);
  isOwner = true;
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "postDetails.actions.markAsReturned" }));

  await waitFor(() =>
    expect(updatePost).toHaveBeenCalledWith("1", expect.objectContaining({ status: 1, reward: 50, latitude: 40.4, longitude: 49.8 })));
});

test("a signed-in visitor can say that a found item is theirs", async () => {
  signedIn = true;
  type = 1;
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "claim.action" }));

  expect(screen.getByRole("button", { name: "claim.submit" })).not.toBeNull();
});

test("a lost item cannot be claimed", async () => {
  signedIn = true;
  openPost();

  expect(await screen.findByRole("button", { name: "chat.startChat" })).not.toBeNull();
  expect(screen.queryByRole("button", { name: "claim.action" })).toBeNull();
});

test("someone who already claimed sees the state instead of the form", async () => {
  signedIn = true;
  type = 1;
  vi.mocked(getPostClaims).mockResolvedValueOnce([claim]);
  openPost();

  expect(await screen.findByText("claim.claimant.0")).not.toBeNull();
  expect(screen.queryByRole("button", { name: "claim.action" })).toBeNull();
  expect(screen.getByRole("button", { name: "claim.openChat" })).not.toBeNull();
});

test("the finder sees the claims on their post", async () => {
  signedIn = true;
  isOwner = true;
  type = 1;
  vi.mocked(getPostClaims).mockResolvedValueOnce([claim]);
  openPost();

  expect(await screen.findByText("A dog photo inside")).not.toBeNull();
});

test("a post shows how many items its author has returned", async () => {
  returnedCount = 3;
  openPost();

  expect(await screen.findByText("postDetails.returned.count")).not.toBeNull();
});

test("nobody is shown as having returned zero items", async () => {
  openPost();

  await screen.findByRole("heading", { name: "Lost wallet" });
  expect(screen.queryByText("postDetails.returned.count")).toBeNull();
});

test("the owner of a lost item names who brought it back", async () => {
  isOwner = true;
  const chat = { itemPostId: "1", otherUserId: "u7", otherUserFullName: "Rauf" };
  vi.mocked(getUserChats).mockResolvedValueOnce([
    chat, { ...chat, itemPostId: "other post", otherUserFullName: "Leyla" },
  ] as Awaited<ReturnType<typeof getUserChats>>);
  openPost();

  fireEvent.click(await screen.findByRole("button", { name: "postDetails.actions.markAsReturned" }));
  const who = await screen.findByLabelText("postDetails.returned.question");
  expect(screen.queryByRole("option", { name: "Leyla" })).toBeNull();
  fireEvent.change(who, { target: { value: "u7" } });
  fireEvent.click(screen.getByRole("button", { name: "common.save" }));

  await waitFor(() =>
    expect(updatePost).toHaveBeenCalledWith("1", expect.objectContaining({ status: 1, returnedByUserId: "u7" })));
});

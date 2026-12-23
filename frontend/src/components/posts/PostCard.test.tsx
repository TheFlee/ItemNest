import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test } from "vitest";
import i18n from "../../i18n";
import type { ItemPost } from "../../types/post";
import PostCard from "./PostCard";

const post = {
  id: "1", slug: "wallet", title: "Black wallet", description: "Leather", type: 0, status: 0, color: 1,
  location: "Baku", eventDate: "2026-12-01T10:00:00Z", categoryName: "Wallet", userFullName: "Test User",
  primaryImageUrl: "", images: [], isOwner: false, isFavorited: false,
} as unknown as ItemPost;

function show(extra: Partial<ItemPost>) {
  return render(
    <MemoryRouter>
      <PostCard post={{ ...post, ...extra }} />
    </MemoryRouter>
  ).container;
}

beforeEach(() => i18n.changeLanguage("az"));
afterEach(cleanup);

test("a post without a photo shows its category icon and no photo area", () => {
  const card = show({});

  expect(card.querySelector('ion-icon[name="wallet-outline"]')).not.toBeNull();
  expect(card.querySelector(".aspect-video")).toBeNull();
});

test("a post with a photo shows the photo", () => {
  const card = show({ primaryImageUrl: "/uploads/a.jpg" });

  expect(card.querySelector("img")).not.toBeNull();
});

test("known categories are translated, ones added by admins keep their name", () => {
  show({});
  expect(screen.queryByText("Cüzdan")).not.toBeNull();
  cleanup();

  show({ categoryName: "Musiqi alətləri" });
  expect(screen.queryByText("Musiqi alətləri")).not.toBeNull();
});

test.each([
  ["an open post shows its reward", 0, true],
  ["a returned post no longer offers its reward", 1, false],
])("%s", (_, status, isShown) => {
  show({ reward: 1500, status });

  expect(screen.queryByText("Mükafat 1 500 ₼") !== null).toBe(isShown);
});

test("the title opens the post", () => {
  show({ primaryImageUrl: "/uploads/a.jpg" });

  expect(screen.getByRole("link", { name: "Black wallet" }).getAttribute("href")).toBe("/en/posts/wallet");
});

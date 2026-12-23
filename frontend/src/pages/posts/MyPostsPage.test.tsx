import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getMyPosts } from "../../api/itemPostApi";
import i18n from "../../i18n";
import MyPostsPage from "./MyPostsPage";

vi.mock("../../api/itemPostApi", () => ({ getMyPosts: vi.fn() }));
vi.mock("../../components/posts/PostCard", () => ({
  default: ({ post }: { post: { title: string } }) => <p>{post.title}</p>,
}));

const posts = [
  { id: "1", title: "Open wallet", status: 0, type: 0 },
  { id: "2", title: "Open phone", status: 0, type: 1 },
  { id: "3", title: "Returned keys", status: 1, type: 1 },
];

function open(items: unknown[], url = "/en/my-posts") {
  vi.mocked(getMyPosts).mockResolvedValue(items as never);
  render(
    <MemoryRouter initialEntries={[url]}>
      <MyPostsPage />
    </MemoryRouter>
  );
}

beforeEach(() => i18n.changeLanguage("en"));
afterEach(cleanup);

test("tabs show the posts of one status", async () => {
  open(posts);
  fireEvent.click(await screen.findByRole("button", { name: "Returned 1" }));

  expect(screen.queryByText("Returned keys")).not.toBeNull();
  expect(screen.queryByText("Open wallet")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "All 3" }));
  expect(screen.queryByText("Open wallet")).not.toBeNull();
});

test("a tab can be opened from its address, and an empty one says so", async () => {
  open(posts, "/en/my-posts?status=closed");

  expect(await screen.findByText("No posts with this status.")).not.toBeNull();
});

test("someone without posts is offered to create one", async () => {
  open([]);

  const text = await screen.findByText("You have not posted anything yet.");
  expect(text.parentElement!.querySelector("a")!.getAttribute("href")).toBe("/en/create-post");
});

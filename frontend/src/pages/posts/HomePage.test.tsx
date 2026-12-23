import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getMapPosts, getPosts } from "../../api/itemPostApi";
import type { PostFilterParams } from "../../types/post";
import HomePage from "./HomePage";

vi.mock("../../api/itemPostApi", () => ({ getPosts: vi.fn(), getMapPosts: vi.fn() }));
vi.mock("../../components/map/PostsMap", () => ({
  default: ({ posts, totalCount }: { posts: object[]; totalCount: number }) => <p>{`map ${posts.length}/${totalCount}`}</p>,
}));
vi.mock("../../api/categoryApi", () => ({ getCategories: vi.fn(async () => [{ id: 3, name: "Keys" }]) }));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("react-i18next", async (importOriginal) => {
  const t = (key: string) => key;
  return { ...(await importOriginal<object>()), useTranslation: () => ({ t, i18n: { language: "en" } }) };
});
vi.mock("../../components/posts/PostCard", () => ({
  default: ({ post }: { post: { title: string } }) => <p>{post.title}</p>,
}));

const page = (title: string) => ({
  items: [{ id: title, title }],
  pageNumber: 1,
  pageSize: 9,
  totalPages: 5,
  totalCount: 45,
  hasPreviousPage: false,
  hasNextPage: true,
});

function openHome(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <HomePage />
    </MemoryRouter>
  );
}

function search(text: string) {
  fireEvent.change(screen.getAllByPlaceholderText("home.searchPlaceholder")[0], { target: { value: text } });
}

beforeEach(() => {
  window.scrollTo = vi.fn();
  vi.mocked(getPosts).mockReset();
});

afterEach(cleanup);

test("a new search starts from the first page", async () => {
  vi.mocked(getPosts).mockResolvedValue(page("any") as never);
  openHome("/en?page=3");
  await waitFor(() => expect(getPosts).toHaveBeenCalledWith(expect.objectContaining({ pageNumber: 3 })));

  search("wallet");

  await waitFor(() =>
    expect(getPosts).toHaveBeenLastCalledWith(expect.objectContaining({ searchTerm: "wallet", pageNumber: 1 }))
  );
});

test("a slow response for an older search does not replace newer results", async () => {
  const answers: Record<string, (value: never) => void> = {};
  vi.mocked(getPosts).mockImplementation(
    (params: PostFilterParams) =>
      new Promise((resolve) => {
        answers[params.searchTerm ?? ""] = resolve as never;
      })
  );
  openHome("/en");
  search("w");
  search("wallet");

  await act(async () => answers["wallet"](page("newer") as never));
  await act(async () => answers["w"](page("older") as never));

  expect(screen.queryByText("newer")).not.toBeNull();
  expect(screen.queryByText("older")).toBeNull();
});

test("the two post buttons open the form with the type already chosen", async () => {
  vi.mocked(getPosts).mockResolvedValue(page("any") as never);
  openHome("/en");

  expect((await screen.findByText("home.hero.ctaLost")).closest("a")!.getAttribute("href")).toBe("/en/create-post?type=lost");
  expect(screen.getByText("home.hero.ctaFound").closest("a")!.getAttribute("href")).toBe("/en/create-post?type=found");
});

test("there is one search box", async () => {
  vi.mocked(getPosts).mockResolvedValue(page("any") as never);
  openHome("/en");

  expect(await screen.findAllByPlaceholderText("home.searchPlaceholder")).toHaveLength(1);
});

test("choosing a category shows its posts and keeps the choice in the address", async () => {
  vi.mocked(getPosts).mockResolvedValue(page("any") as never);
  openHome("/en?page=3");

  fireEvent.click(await screen.findByRole("button", { name: "Keys" }));

  await waitFor(() =>
    expect(getPosts).toHaveBeenLastCalledWith(expect.objectContaining({ categoryId: 3, pageNumber: 1 }))
  );
  expect(screen.getByRole("button", { name: "Keys" }).getAttribute("aria-pressed")).toBe("true");
});

test("a site without posts does not offer filters", async () => {
  vi.mocked(getPosts).mockResolvedValue({ ...page("any"), items: [], totalCount: 0, totalPages: 0 } as never);
  openHome("/en");

  expect(await screen.findByText("home.noPosts")).not.toBeNull();
  expect(screen.queryByRole("button", { name: "Keys" })).toBeNull();
  expect(screen.queryByRole("combobox")).toBeNull();
});

test("filters stay when they match nothing", async () => {
  vi.mocked(getPosts).mockResolvedValue({ ...page("any"), items: [], totalCount: 0, totalPages: 0 } as never);
  openHome("/en?categoryId=3");

  expect(await screen.findByText("home.noFilteredResults")).not.toBeNull();
  expect(await screen.findByRole("button", { name: "Keys" })).not.toBeNull();
});

test("the reward filter can be turned on and off", async () => {
  vi.mocked(getPosts).mockResolvedValue(page("any") as never);
  openHome("/en?page=3");
  const button = await screen.findByRole("button", { name: "common.withReward" });

  fireEvent.click(button);
  await waitFor(() =>
    expect(getPosts).toHaveBeenLastCalledWith(expect.objectContaining({ hasReward: true, pageNumber: 1 }))
  );
  expect(button.getAttribute("aria-pressed")).toBe("true");

  fireEvent.click(button);
  await waitFor(() => expect(getPosts).toHaveBeenLastCalledWith(expect.objectContaining({ hasReward: undefined })));
});

// Found posts never have a reward, so both filters together would always be empty.
test("the reward and found filters replace each other", async () => {
  vi.mocked(getPosts).mockResolvedValue(page("any") as never);
  openHome("/en?type=1");

  fireEvent.click(await screen.findByRole("button", { name: "common.withReward" }));
  await waitFor(() =>
    expect(getPosts).toHaveBeenLastCalledWith(expect.objectContaining({ hasReward: true, type: undefined }))
  );

  fireEvent.change(screen.getByRole("combobox", { name: "common.type" }), { target: { value: "1" } });
  await waitFor(() =>
    expect(getPosts).toHaveBeenLastCalledWith(expect.objectContaining({ hasReward: undefined, type: 1 }))
  );
});

test("the map shows the same search and stays open when a filter changes", async () => {
  vi.mocked(getPosts).mockResolvedValue(page("any") as never);
  vi.mocked(getMapPosts).mockResolvedValue([{ id: "1" }] as never);
  openHome("/en?search=wallet");
  await screen.findByText("any");
  expect(getMapPosts).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "map.show" }));

  expect(await screen.findByText("map 1/45")).not.toBeNull();
  expect(screen.queryByText("any")).toBeNull();
  expect(getMapPosts).toHaveBeenLastCalledWith(expect.objectContaining({ searchTerm: "wallet" }));

  fireEvent.click(screen.getByRole("button", { name: "common.withReward" }));

  await waitFor(() => expect(getMapPosts).toHaveBeenLastCalledWith(expect.objectContaining({ hasReward: true })));
  expect(await screen.findByText("map 1/45")).not.toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "map.showList" }));

  expect(await screen.findByText("any")).not.toBeNull();
});

import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getPosts } from "../../api/itemPostApi";
import type { PostFilterParams } from "../../types/post";
import HomePage from "./HomePage";

vi.mock("../../api/itemPostApi", () => ({ getPosts: vi.fn() }));
vi.mock("../../api/categoryApi", () => ({ getCategories: vi.fn(async () => []) }));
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

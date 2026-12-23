import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createPost } from "../../api/itemPostApi";
import i18n from "../../i18n";
import CreatePostPage from "./CreatePostPage";

vi.mock("../../api/itemPostApi", () => ({ createPost: vi.fn(() => new Promise(() => {})) }));
vi.mock("../../components/map/LazyMap", () => ({
  default: ({ onPick }: { onPick: (point: object) => void }) => (
    <button type="button" onClick={() => onPick({ latitude: 40.4, longitude: 49.8 })}>pick</button>
  ),
}));
vi.mock("../../api/itemImageApi", () => ({ uploadImages: vi.fn() }));
vi.mock("../../api/categoryApi", () => ({ getCategories: async () => [{ id: 1, name: "Wallet" }] }));
vi.mock("../../context/ToastContext", () => ({ useToast: () => ({ show: () => {} }) }));

function open(url: string) {
  render(
    <MemoryRouter initialEntries={[url]}>
      <CreatePostPage />
    </MemoryRouter>
  );
}

beforeEach(() => i18n.changeLanguage("en"));
afterEach(cleanup);

test("the form appears after choosing lost or found", async () => {
  open("/en/create-post");
  const found = await screen.findByRole("radio", { name: /I found something/ });
  expect(screen.queryByText("Title")).toBeNull();

  fireEvent.click(found);

  expect(screen.queryByText("Title")).not.toBeNull();
});

async function fillAndSend() {
  fireEvent.change(await screen.findByPlaceholderText(/Lost black wallet/), { target: { value: "Wallet" } });
  fireEvent.change(screen.getByPlaceholderText(/Describe the item/), { target: { value: "Black" } });
  fireEvent.change(screen.getByPlaceholderText(/28 May metro station/), { target: { value: "Metro" } });
  const [color, category] = screen.getAllByRole("combobox");
  fireEvent.change(color, { target: { value: "1" } });
  fireEvent.change(category, { target: { value: "1" } });
  const date = document.querySelector('input[type="datetime-local"]')!;
  fireEvent.change(date, { target: { value: "2026-12-01T10:00" } });
  fireEvent.submit(date.closest("form")!);
}

test.each([["lost", 0], ["found", 1]])("a link with type=%s sends that type", async (type, value) => {
  open(`/en/create-post?type=${type}`);

  await fillAndSend();

  expect(createPost).toHaveBeenLastCalledWith(expect.objectContaining({ type: value }));
});

test.each([["50", 50], ["", null]])("a reward of '%s' on a lost item is sent as %s", async (typed, sent) => {
  open("/en/create-post?type=lost");
  fireEvent.change(await screen.findByLabelText(/Reward in manats/), { target: { value: typed } });

  await fillAndSend();

  expect(createPost).toHaveBeenLastCalledWith(expect.objectContaining({ reward: sent }));
});

test("a found item cannot ask for a reward", async () => {
  open("/en/create-post?type=lost");
  fireEvent.change(await screen.findByLabelText(/Reward in manats/), { target: { value: "50" } });
  fireEvent.click(screen.getByRole("radio", { name: /I found something/ }));
  expect(screen.queryByLabelText(/Reward in manats/)).toBeNull();

  await fillAndSend();

  expect(createPost).toHaveBeenLastCalledWith(expect.objectContaining({ reward: null }));
});

test("a point marked on the map is sent with the post", async () => {
  open("/en/create-post?type=lost");
  fireEvent.click(await screen.findByRole("button", { name: "Mark on the map" }));
  fireEvent.click(screen.getByRole("button", { name: "pick" }));

  await fillAndSend();

  expect(createPost).toHaveBeenLastCalledWith(expect.objectContaining({ latitude: 40.4, longitude: 49.8 }));
});

test("a post without a point is sent without one", async () => {
  open("/en/create-post?type=lost");

  await fillAndSend();

  expect(createPost).toHaveBeenLastCalledWith(expect.objectContaining({ latitude: null, longitude: null }));
});

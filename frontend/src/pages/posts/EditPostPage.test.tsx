import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { updatePost } from "../../api/itemPostApi";
import i18n from "../../i18n";
import EditPostPage from "./EditPostPage";

let type = 0;

vi.mock("../../api/itemPostApi", () => ({
  getPostBySlug: vi.fn(async () => ({
    id: "1", slug: "wallet", title: "Wallet", description: "Black", type, status: 0, color: 1, location: "Baku",
    eventDate: "2026-12-20T10:00:00Z", categoryId: 1, reward: type === 0 ? 50 : null, isOwner: true,
  })),
  updatePost: vi.fn(() => new Promise(() => {})),
}));
vi.mock("../../api/categoryApi", () => ({ getCategories: async () => [{ id: 1, name: "Wallet" }] }));
vi.mock("../../context/ToastContext", () => ({ useToast: () => ({ show: () => {} }) }));

function open() {
  render(
    <MemoryRouter initialEntries={["/en/posts/wallet/edit"]}>
      <Routes>
        <Route path="/:lang/posts/:slug/edit" element={<EditPostPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(() => i18n.changeLanguage("en"));
afterEach(() => {
  cleanup();
  type = 0;
});

test.each([["80", 80], ["", null]])("the reward can be changed to '%s'", async (typed, sent) => {
  open();
  const reward = (await screen.findByLabelText(/Reward in manats/)) as HTMLInputElement;
  expect(reward.value).toBe("50");

  fireEvent.change(reward, { target: { value: typed } });
  fireEvent.submit(reward.closest("form")!);

  await waitFor(() => expect(updatePost).toHaveBeenLastCalledWith("1", expect.objectContaining({ reward: sent })));
});

test("a found post has no reward field", async () => {
  type = 1;
  open();

  expect(await screen.findByDisplayValue("Baku")).not.toBeNull();
  expect(screen.queryByLabelText(/Reward in manats/)).toBeNull();
});

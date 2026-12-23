import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import i18n from "../../i18n";
import { blockUser, unblockUser } from "../../api/userApi";
import ChatPage from "./ChatPage";

const chat = vi.hoisted(() => ({ canMessage: true, isBlockedByMe: false }));

vi.mock("../../api/chatApi", () => ({
  getUserChats: vi.fn(async () => [
    {
      id: "c1", itemPostSlug: "black-wallet", itemPostTitle: "Black wallet",
      otherUserId: "u2", otherUserFullName: "Murad Aliyev", ...chat,
    },
  ]),
}));
vi.mock("../../api/userApi", () => ({ blockUser: vi.fn(async () => {}), unblockUser: vi.fn(async () => {}) }));
vi.mock("../../hooks/useChat", () => ({
  useChat: () => ({ messages: [], isConnected: true, sendMessage: vi.fn() }),
}));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1" }, token: "t" }) }));
vi.mock("../../context/ToastContext", () => ({ useToast: () => ({ show: vi.fn() }) }));

beforeEach(() => i18n.changeLanguage("en"));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  Object.assign(chat, { canMessage: true, isBlockedByMe: false });
});

function open() {
  render(
    <MemoryRouter initialEntries={["/en/chats/c1"]}>
      <Routes>
        <Route path="/:lang/chats/:chatId" element={<ChatPage />} />
      </Routes>
    </MemoryRouter>
  );
}

test("a chat shows who it is with and which post it is about", async () => {
  open();

  expect(await screen.findByRole("heading", { name: "Murad Aliyev" })).not.toBeNull();
  expect(screen.getByRole("link", { name: "Black wallet" }).getAttribute("href")).toBe("/en/posts/black-wallet");
  expect(screen.getByText(/Don't send money before you have the item/)).not.toBeNull();
});

test("blocking someone closes the chat for writing, and it can be undone there", async () => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  open();

  fireEvent.click(await screen.findByRole("button", { name: "Block" }));

  expect(await screen.findByText(/You blocked Murad Aliyev/)).not.toBeNull();
  expect(blockUser).toHaveBeenCalledWith("u2");
  expect(screen.queryByRole("textbox")).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Unblock" }));

  await waitFor(() => expect(screen.getByRole("textbox")).not.toBeNull());
  expect(unblockUser).toHaveBeenCalledWith("u2");
});

test("someone who was blocked cannot write or unblock, and is not told why", async () => {
  chat.canMessage = false;
  open();

  expect(await screen.findByText("You can't write to this person.")).not.toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(screen.queryByRole("button", { name: "Unblock" })).toBeNull();
});

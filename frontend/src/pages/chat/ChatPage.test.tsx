import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import i18n from "../../i18n";
import ChatPage from "./ChatPage";

vi.mock("../../api/chatApi", () => ({
  getUserChats: vi.fn(async () => [
    { id: "c1", itemPostSlug: "black-wallet", itemPostTitle: "Black wallet", otherUserFullName: "Murad Aliyev" },
  ]),
}));
vi.mock("../../hooks/useChat", () => ({
  useChat: () => ({ messages: [], isConnected: true, sendMessage: vi.fn() }),
}));
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ user: { id: "u1" }, token: "t" }) }));
vi.mock("../../context/ToastContext", () => ({ useToast: () => ({ show: vi.fn() }) }));

beforeEach(() => i18n.changeLanguage("en"));
afterEach(cleanup);

test("a chat shows who it is with and which post it is about", async () => {
  render(
    <MemoryRouter initialEntries={["/en/chats/c1"]}>
      <Routes>
        <Route path="/:lang/chats/:chatId" element={<ChatPage />} />
      </Routes>
    </MemoryRouter>
  );

  expect(await screen.findByRole("heading", { name: "Murad Aliyev" })).not.toBeNull();
  expect(screen.getByRole("link", { name: "Black wallet" }).getAttribute("href")).toBe("/en/posts/black-wallet");
  expect(screen.getByText(/Don't send money before you have the item/)).not.toBeNull();
});

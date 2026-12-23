import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import i18n from "../../i18n";
import Footer from "./Footer";
import Navbar from "./Navbar";

const auth = vi.hoisted(() => ({ roles: null as string[] | null }));

vi.mock("../../api/chatApi", () => ({ getUserChats: async () => [{ unreadCount: 3 }] }));
vi.mock("../../api/alertApi", () => ({ getAlerts: async () => [{ isRead: false }, { isRead: false }, { isRead: true }] }));
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => {
    const user = auth.roles && { id: "1", fullName: "Test User", email: "a@b.c", roles: auth.roles };
    return { user, isAuthenticated: !!user, logout: () => {} };
  },
}));

function show(element: React.ReactNode, roles: string[] | null) {
  auth.roles = roles;
  render(
    <MemoryRouter initialEntries={["/en"]}>
      <Routes>
        <Route path="/:lang/*" element={element} />
      </Routes>
    </MemoryRouter>
  );
}

const links = () => screen.getAllByRole("link").map((link) => link.getAttribute("href"));

beforeEach(() => i18n.changeLanguage("en"));
afterEach(cleanup);

test("the main menu has only the daily pages", () => {
  show(<Navbar />, ["User"]);

  expect(links()).toEqual(["/en", "/en", "/en/my-posts", "/en/chats", "/en/alerts", "/en/create-post"]);
});

test("the unread count is shown next to Messages", async () => {
  show(<Navbar />, ["User"]);

  expect((await screen.findByText("3")).closest("a")!.getAttribute("href")).toBe("/en/chats");
});

test("the bell shows how many alerts are new", async () => {
  show(<Navbar />, ["User"]);

  expect((await screen.findByRole("link", { name: "Alerts, 2 new" })).getAttribute("href")).toBe("/en/alerts");
});

test("guests have no bell", () => {
  show(<Navbar />, null);

  expect(links()).not.toContain("/en/alerts");
});

test("the name opens the personal menu, and Escape closes it", () => {
  show(<Navbar />, ["User"]);
  const button = screen.getByRole("button", { name: /Test User/ });

  fireEvent.click(button);
  expect(links()).toEqual(expect.arrayContaining(["/en/favorites", "/en/my-reports", "/en/account"]));
  expect(links()).not.toContain("/en/admin/dashboard");

  fireEvent.keyDown(document, { key: "Escape" });
  expect(links()).not.toContain("/en/account");
});

test("admins get one Admin link", () => {
  show(<Navbar />, ["Admin"]);
  fireEvent.click(screen.getByRole("button", { name: /Test User/ }));

  expect(links().filter((href) => href!.includes("/admin/"))).toEqual(["/en/admin/dashboard"]);
});

test("the phone menu closes after choosing a page", () => {
  show(<Navbar />, ["User"]);
  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  const inMenu = screen.getAllByRole("link", { name: "My posts" });
  expect(inMenu).toHaveLength(2);

  fireEvent.click(inMenu[1]);

  expect(screen.getAllByRole("link", { name: "My posts" })).toHaveLength(1);
});

test("the footer offers login only to guests", () => {
  show(<Footer />, null);
  expect(links()).toEqual(["/en", "/en/login", "/en/register", "/en/privacy"]);
  cleanup();

  show(<Footer />, ["User"]);
  expect(links()).toEqual(["/en", "/en/my-posts", "/en/chats", "/en/create-post", "/en/privacy"]);
});

test("Browse is marked as the current page on the home address", () => {
  show(<Navbar />, null);

  expect(screen.getByRole("link", { name: "Browse" }).getAttribute("aria-current")).toBe("page");
});

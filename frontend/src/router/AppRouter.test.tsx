import { cleanup, render, waitFor } from "@testing-library/react";
import { Outlet } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import i18n from "../i18n";
import AppRouter from "./AppRouter";

const auth = vi.hoisted(() => ({ signedIn: true }));

// Requests never finish, so every page is checked while it is still loading.
vi.mock("axios", () => {
  const pending = () => new Promise(() => {});
  const client = {
    get: pending, post: pending, put: pending, delete: pending,
    interceptors: { request: { use: () => {} }, response: { use: () => {} } },
  };
  return { default: { ...client, create: () => client } };
});
vi.mock("../hooks/useChat", () => ({
  useChat: () => ({ messages: [], isLoading: true, connectionStatus: "connecting", sendMessage: async () => {} }),
}));
vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: auth.signedIn ? { id: "1", fullName: "Test Admin", email: "a@b.c", roles: ["Admin"] } : null,
    isAuthenticated: auth.signedIn,
    isLoading: false,
  }),
}));
vi.mock("../layouts/MainLayout", () => ({ default: () => <Outlet /> }));
vi.mock("../layouts/AuthLayout", () => ({ default: () => <Outlet /> }));

beforeEach(() => {
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  document.title = "";
});

afterEach(cleanup);

test.each([
  ["/en", "Home"],
  ["/az", "Ana səhifə"],
  ["/en/login", "Login"],
  ["/az/login", "Daxil ol"],
  ["/en/register", "Register"],
  ["/en/dashboard", "Dashboard"],
  ["/en/account", "Account"],
  ["/en/favorites", "Favorites"],
  ["/en/my-posts", "My Posts"],
  ["/en/create-post", "Create Post"],
  ["/en/posts/lost-wallet/edit", "Edit Post"],
  ["/en/my-reports", "My Reports"],
  ["/en/chats", "Chats"],
  ["/en/chats/1", "Chat"],
  ["/en/admin/dashboard", "Admin Dashboard"],
  ["/en/admin/reports", "Admin Reports"],
  ["/en/admin/posts", "Admin Posts"],
  ["/en/admin/users", "Admin Users"],
  ["/en/admin/categories", "Categories"],
])("%s shows '%s' in the browser tab", async (path, title) => {
  auth.signedIn = !/login|register/.test(path);
  await i18n.changeLanguage(path.slice(1, 3));
  window.history.pushState({}, "", path);

  render(<AppRouter />);

  await waitFor(() => expect(document.title).toBe(`${title} | ItemNest`));
});

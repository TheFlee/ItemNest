import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    login: async () => {
      auth.signedIn = true;
    },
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
  ["/en/account", "Account"],
  ["/en/favorites", "Saved"],
  ["/en/my-posts", "My posts"],
  ["/en/create-post", "Post an item"],
  ["/en/posts/lost-wallet/edit", "Edit post"],
  ["/en/my-reports", "My reports"],
  ["/en/chats", "Messages"],
  ["/en/chats/1", "Chat"],
  ["/en/admin/dashboard", "Overview · Admin"],
  ["/en/admin/reports", "Reports · Admin"],
  ["/en/admin/posts", "Posts · Admin"],
  ["/en/admin/users", "Users · Admin"],
  ["/en/admin/categories", "Categories · Admin"],
  ["/en/no-such-page", "Page not found"],
  ["/az/no-such-page", "Səhifə tapılmadı"],
])("%s shows '%s' in the browser tab", async (path, title) => {
  auth.signedIn = !/login|register/.test(path);
  await i18n.changeLanguage(path.slice(1, 3));
  window.history.pushState({}, "", path);

  render(<AppRouter />);

  await waitFor(() => expect(document.title).toBe(`${title} | ItemNest`));
});

async function open(path: string) {
  await i18n.changeLanguage(path.startsWith("/az") ? "az" : "en");
  window.history.pushState({}, "", path);
  render(<AppRouter />);
}

test("the old dashboard address opens the posts", async () => {
  auth.signedIn = true;
  await open("/az/dashboard");

  await waitFor(() => expect(window.location.pathname).toBe("/az"));
});

test("an address without a language keeps its page", async () => {
  auth.signedIn = true;
  await open("/posts/lost-wallet?from=chat");

  await waitFor(() => expect(window.location.pathname + window.location.search).toBe("/en/posts/lost-wallet?from=chat"));
});

test("after login the user returns to the page they wanted", async () => {
  auth.signedIn = false;
  await open("/en/create-post?type=lost");
  await waitFor(() => expect(window.location.pathname).toBe("/en/login"));

  fireEvent.submit(screen.getByPlaceholderText("Enter your email").closest("form")!);

  await waitFor(() => expect(window.location.pathname + window.location.search).toBe("/en/create-post?type=lost"));
});

test("a normal login opens the posts", async () => {
  auth.signedIn = false;
  await open("/en/login");

  fireEvent.submit(screen.getByPlaceholderText("Enter your email").closest("form")!);

  await waitFor(() => expect(window.location.pathname).toBe("/en"));
});

test("opening another page starts at its top", async () => {
  auth.signedIn = false;
  await open("/en/login");
  expect(window.scrollTo).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("link", { name: "Register" }));

  await waitFor(() => expect(window.location.pathname).toBe("/en/register"));
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
});

test("going back leaves the scroll position to the browser", async () => {
  auth.signedIn = true;
  await open("/en/favorites");
  await waitFor(() => expect(document.title).toBe("Saved | ItemNest"));
  vi.mocked(window.scrollTo).mockClear();

  window.history.pushState({}, "", "/en/my-reports");
  fireEvent.popState(window);

  await waitFor(() => expect(document.title).toBe("My reports | ItemNest"));
  expect(window.scrollTo).not.toHaveBeenCalled();
});

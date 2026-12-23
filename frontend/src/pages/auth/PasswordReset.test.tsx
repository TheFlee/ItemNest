import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import i18n from "../../i18n";
import ForgotPasswordPage from "./ForgotPasswordPage";
import LoginPage from "./LoginPage";
import ResetPasswordPage from "./ResetPasswordPage";

const api = vi.hoisted(() => ({
  isPasswordResetAvailable: vi.fn(async () => true),
  forgotPassword: vi.fn(async () => {}),
  resetPassword: vi.fn(async () => {}),
}));
const login = vi.hoisted(() => vi.fn(async () => {}));

vi.mock("../../api/authApi", () => api);
vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ login, googleLogin: async () => {} }) }));
vi.mock("../../components/auth/GoogleLoginButton", () => ({ default: () => null }));

beforeEach(async () => {
  vi.clearAllMocks();
  api.isPasswordResetAvailable.mockResolvedValue(true);
  await i18n.changeLanguage("en");
});

afterEach(cleanup);

function open(address: string) {
  render(
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route path="/:lang/login" element={<LoginPage />} />
        <Route path="/:lang/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/:lang/reset-password" element={<ResetPasswordPage />} />
        <Route path="/:lang" element={<p>Home page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

test("login links to the password reset page", async () => {
  open("/en/login");

  const link = await screen.findByRole("link", { name: "Forgot password?" });

  expect(link.getAttribute("href")).toBe("/en/forgot-password");
});

test("login has no reset link when the server cannot send email", async () => {
  api.isPasswordResetAvailable.mockResolvedValue(false);
  open("/en/login");

  await waitFor(() => expect(api.isPasswordResetAvailable).toHaveBeenCalled());

  expect(screen.queryByRole("link", { name: "Forgot password?" })).toBeNull();
});

test("asking for a link sends the email and the page language, then says what to do", async () => {
  open("/en/forgot-password");

  type("Email", "aylin@example.com");
  fireEvent.click(screen.getByRole("button", { name: "Send link" }));

  expect(await screen.findByRole("heading", { name: "Check your email" })).toBeTruthy();
  expect(api.forgotPassword).toHaveBeenCalledWith({ email: "aylin@example.com", language: "en" });
});

test("a new password is saved with the link's token and signs the person in", async () => {
  open("/en/reset-password#email=aylin%2Btest%40example.com&token=abc_123");

  type("New password", "new-password");
  type("Repeat new password", "new-password");
  fireEvent.click(screen.getByRole("button", { name: "Save password" }));

  expect(await screen.findByText("Home page")).toBeTruthy();
  expect(api.resetPassword).toHaveBeenCalledWith({
    email: "aylin+test@example.com",
    token: "abc_123",
    newPassword: "new-password",
  });
  expect(login).toHaveBeenCalledWith({ email: "aylin+test@example.com", password: "new-password" });
});

test("two different passwords are not sent", () => {
  open("/en/reset-password#email=a%40example.com&token=abc");

  type("New password", "new-password");
  type("Repeat new password", "other-password");
  fireEvent.click(screen.getByRole("button", { name: "Save password" }));

  expect(screen.getByRole("alert").textContent).toBe("Passwords do not match.");
  expect(api.resetPassword).not.toHaveBeenCalled();
});

test("an incomplete link offers a new one instead of a form", () => {
  open("/en/reset-password");

  expect(screen.queryByLabelText("New password")).toBeNull();
  expect(screen.getByRole("link", { name: "Get a new link" }).getAttribute("href")).toBe("/en/forgot-password");
});

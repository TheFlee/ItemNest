import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import i18n from "../../i18n";
import RegisterPage from "./RegisterPage";

const register = vi.hoisted(() => vi.fn(async () => {}));

vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ register, googleLogin: async () => {} }),
}));
vi.mock("../../components/auth/GoogleLoginButton", () => ({ default: () => null }));

beforeEach(async () => {
  register.mockClear();
  await i18n.changeLanguage("en");
});

afterEach(cleanup);

function signUpWith(password: string) {
  render(
    <MemoryRouter initialEntries={["/en/register"]}>
      <Routes>
        <Route path="/:lang/register" element={<RegisterPage />} />
        <Route path="*" element={null} />
      </Routes>
    </MemoryRouter>
  );
  const type = (placeholder: string, value: string) =>
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

  type("Enter your full name", "Aylin Mammadova");
  type("Enter your email", "aylin@example.com");
  type("Create password", password);
  type("Repeat password", password);
  fireEvent.submit(screen.getByPlaceholderText("Create password").closest("form")!);
}

test("the password field says how long the password must be", () => {
  signUpWith("");

  const hintId = screen.getByPlaceholderText("Create password").getAttribute("aria-describedby");
  expect(document.getElementById(hintId ?? "")?.textContent).toBe("At least 6 characters");
});

test("a password under 6 characters is explained and not sent", () => {
  signUpWith("12345");

  expect(screen.getByRole("alert").textContent).toBe("Password must be at least 6 characters long.");
  expect(register).not.toHaveBeenCalled();
});

test("a password of 6 characters is accepted", async () => {
  signUpWith("123456");

  await waitFor(() => expect(register).toHaveBeenCalledOnce());
});

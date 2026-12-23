import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { deleteMyAccount, getBlockedUsers, unblockUser } from "../../api/userApi";
import i18n from "../../i18n";
import BlockedUsers from "./BlockedUsers";
import DeleteAccount from "./DeleteAccount";

const logout = vi.hoisted(() => vi.fn());
let hasPassword = true;

vi.mock("../../api/userApi", () => ({
  deleteMyAccount: vi.fn(async () => {}), getBlockedUsers: vi.fn(), unblockUser: vi.fn(async () => {}),
}));
vi.mock("../../context/AuthContext", () => ({
  useAuth: () => ({ user: { email: "me@itemnest.test", hasPassword, roles: ["User"] }, logout }),
}));
vi.mock("../../context/ToastContext", () => ({ useToast: () => ({ show: vi.fn() }) }));

function show(element: React.ReactNode) {
  render(
    <MemoryRouter initialEntries={["/en/account"]}>
      <Routes>
        <Route path="/:lang/*" element={element} />
      </Routes>
    </MemoryRouter>
  );
}

const openForm = () => fireEvent.click(screen.getByRole("button", { name: "Delete my account" }));
const confirmButton = () => screen.getByRole("button", { name: "Delete forever" });

beforeEach(async () => {
  vi.clearAllMocks();
  hasPassword = true;
  await i18n.changeLanguage("en");
});
afterEach(cleanup);

test("deleting the account takes the password, then signs out", async () => {
  show(<DeleteAccount />);
  openForm();

  fireEvent.change(screen.getByLabelText(/Current password/), { target: { value: "secret1" } });
  fireEvent.click(confirmButton());

  await waitFor(() => expect(logout).toHaveBeenCalledOnce());
  expect(deleteMyAccount).toHaveBeenCalledWith({ currentPassword: "secret1" });
});

test("people who sign in with Google type their email instead", async () => {
  hasPassword = false;
  show(<DeleteAccount />);
  openForm();

  fireEvent.change(screen.getByLabelText(/Your email/), { target: { value: "me@itemnest.test" } });
  fireEvent.click(confirmButton());

  await waitFor(() => expect(deleteMyAccount).toHaveBeenCalledWith({ email: "me@itemnest.test" }));
});

test("a refused deletion shows why and keeps the person signed in", async () => {
  vi.mocked(deleteMyAccount).mockRejectedValueOnce({ response: { data: { detail: "Current password is incorrect." } } });
  show(<DeleteAccount />);
  openForm();

  fireEvent.change(screen.getByLabelText(/Current password/), { target: { value: "wrong" } });
  fireEvent.click(confirmButton());

  expect((await screen.findByRole("alert")).textContent).toBe("Current password is incorrect.");
  expect(logout).not.toHaveBeenCalled();
});

test("blocked people are listed and can be unblocked", async () => {
  vi.mocked(getBlockedUsers).mockResolvedValue([{ id: "u2", fullName: "Murad Aliyev" }]);
  show(<BlockedUsers />);

  fireEvent.click(await screen.findByRole("button", { name: "Unblock Murad Aliyev" }));

  await waitFor(() => expect(screen.queryByText("Murad Aliyev")).toBeNull());
  expect(unblockUser).toHaveBeenCalledWith("u2");
});

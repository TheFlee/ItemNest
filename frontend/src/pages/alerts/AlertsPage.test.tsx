import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { getAlerts, markAlertsRead } from "../../api/alertApi";
import i18n from "../../i18n";
import AlertsPage from "./AlertsPage";

vi.mock("../../api/alertApi", () => ({ getAlerts: vi.fn(), markAlertsRead: vi.fn(async () => {}) }));

const alert = {
  id: "a1", isRead: false, createdAt: new Date().toISOString(),
  postSlug: "my-wallet", postTitle: "Lost wallet",
  matchSlug: "found-wallet", matchTitle: "Black wallet by the sea", matchType: 1, matchLocation: "Bulvar", matchImageUrl: null,
};

function open() {
  render(
    <MemoryRouter initialEntries={["/en/alerts"]}>
      <Routes>
        <Route path="/:lang/alerts" element={<AlertsPage />} />
      </Routes>
    </MemoryRouter>
  );
}

beforeEach(async () => {
  vi.clearAllMocks();
  await i18n.changeLanguage("en");
});
afterEach(cleanup);

test("an alert names my post, links to the match and is then marked read", async () => {
  vi.mocked(getAlerts).mockResolvedValue([alert]);
  open();

  const link = await screen.findByRole("link", { name: /Black wallet by the sea/ });
  expect(link.getAttribute("href")).toBe("/en/posts/found-wallet");
  expect(link.textContent).toContain("Lost wallet");
  expect(link.textContent).toContain("New");
  await waitFor(() => expect(markAlertsRead).toHaveBeenCalledOnce());
});

test("without alerts the page explains what will appear", async () => {
  vi.mocked(getAlerts).mockResolvedValue([]);
  open();

  expect(await screen.findByText(/we'll tell you here/)).not.toBeNull();
  expect(markAlertsRead).not.toHaveBeenCalled();
});

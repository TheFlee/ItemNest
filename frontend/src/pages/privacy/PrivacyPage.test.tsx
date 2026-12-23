import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, test, vi } from "vitest";
import Footer from "../../components/layout/Footer";
import i18n from "../../i18n";
import PrivacyPage from "./PrivacyPage";

vi.mock("../../context/AuthContext", () => ({ useAuth: () => ({ isAuthenticated: false }) }));

afterEach(cleanup);

function open(language: string) {
  render(
    <MemoryRouter initialEntries={[`/${language}/privacy`]}>
      <Routes>
        <Route path="/:lang/privacy" element={<><PrivacyPage /><Footer /></>} />
      </Routes>
    </MemoryRouter>
  );
}

test.each([
  ["en", "Privacy", "What everyone can see", 6],
  ["az", "Məxfilik", "Hamının gördüyü məlumatlar", 6],
])("the privacy page is complete in %s and linked from the footer", async (language, title, firstSection, count) => {
  await i18n.changeLanguage(language);
  open(language);

  expect(screen.getByRole("heading", { level: 1, name: title })).not.toBeNull();
  expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(count);
  expect(screen.getByRole("heading", { level: 2, name: firstSection })).not.toBeNull();
  expect(screen.getByRole("link", { name: title }).getAttribute("href")).toBe(`/${language}/privacy`);
});

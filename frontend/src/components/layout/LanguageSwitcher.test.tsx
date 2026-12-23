import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, expect, test } from "vitest";
import LanguageSwitcher from "./LanguageSwitcher";

afterEach(cleanup);

function Address() {
  const { pathname, search, hash } = useLocation();
  return <p data-testid="address">{pathname + search + hash}</p>;
}

test("changing the language keeps the rest of the address, so an emailed link still works", () => {
  render(
    <MemoryRouter initialEntries={["/en/reset-password?a=1#token=abc"]}>
      <Routes>
        <Route path="/:lang/*" element={<><LanguageSwitcher /><Address /></>} />
      </Routes>
    </MemoryRouter>
  );

  fireEvent.click(screen.getByRole("button", { name: "AZ" }));

  expect(screen.getByTestId("address").textContent).toBe("/az/reset-password?a=1#token=abc");
});

import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import GoogleLoginButton from "./GoogleLoginButton";

const initialize = vi.fn();
const renderButton = vi.fn((container: HTMLElement) => {
  container.append(document.createElement("iframe"));
});
const google = { accounts: { id: { initialize, renderButton } } } as unknown as Window["google"];

beforeEach(() => {
  vi.stubEnv("VITE_GOOGLE_CLIENT_ID", "test-client");
  initialize.mockClear();
  renderButton.mockClear();
  window.google = google;
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  document.head.innerHTML = "";
});

test("typing in the form keeps the same Google button", async () => {
  const first = vi.fn();
  const latest = vi.fn();
  const { container, rerender } = render(<GoogleLoginButton onCredential={first} />);
  const button = container.querySelector("iframe");

  // The page passes a new function on every key press.
  rerender(<GoogleLoginButton onCredential={latest} />);

  expect(container.querySelector("iframe")).toBe(button);
  expect(renderButton).toHaveBeenCalledOnce();

  await initialize.mock.calls[0][0].callback({ credential: "token" });
  expect(first).not.toHaveBeenCalled();
  expect(latest).toHaveBeenCalledWith("token");
});

test("sending the form keeps the Google button in place but unusable", () => {
  const { container, rerender } = render(<GoogleLoginButton onCredential={() => {}} />);
  const button = container.querySelector("iframe");

  rerender(<GoogleLoginButton onCredential={() => {}} isDisabled />);

  expect(button).not.toBeNull();
  expect(container.querySelector("iframe")).toBe(button);
  expect(container.firstElementChild?.hasAttribute("inert")).toBe(true);
});

test("the button appears when Google's script loads after the page", () => {
  window.google = undefined;
  const script = document.createElement("script");
  script.setAttribute("src", "https://accounts.google.com/gsi/client");
  script.type = "text/plain";
  document.head.append(script);
  const { container } = render(<GoogleLoginButton onCredential={() => {}} />);
  expect(container.querySelector("iframe")).toBeNull();

  window.google = google;
  script.dispatchEvent(new Event("load"));

  expect(container.querySelector("iframe")).not.toBeNull();
});

test("the button is not wider than a phone screen", () => {
  const width = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(343);

  render(<GoogleLoginButton onCredential={() => {}} />);

  expect(renderButton).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ width: 343 }));
  width.mockRestore();
});

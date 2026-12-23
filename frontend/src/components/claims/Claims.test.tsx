import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import i18n from "../../i18n";
import type { Claim } from "../../types/claim";
import ClaimBar from "./ClaimBar";
import ClaimForm from "./ClaimForm";
import ClaimList from "./ClaimList";

const api = vi.hoisted(() => ({ createClaim: vi.fn(), answerClaim: vi.fn() }));
vi.mock("../../api/claimApi", () => api);

const claim: Claim = {
  id: "c1", itemPostId: "p1", chatId: "chat1", claimantId: "owner", claimantFullName: "Aylin",
  details: "There is a dog photo inside", reward: 40, status: 0, createdAt: "2026-12-20T10:00:00Z",
};

beforeEach(async () => {
  vi.clearAllMocks();
  await i18n.changeLanguage("en");
});
afterEach(cleanup);

function show(element: React.ReactNode) {
  render(
    <MemoryRouter initialEntries={["/en/x"]}>
      <Routes>
        <Route path="/:lang/x" element={element} />
        <Route path="/:lang/chats/:id" element={<p>Chat page</p>} />
      </Routes>
    </MemoryRouter>
  );
}

test("sending a claim opens the chat with the finder", async () => {
  api.createClaim.mockResolvedValue(claim);
  show(<ClaimForm postId="p1" />);

  fireEvent.change(screen.getByLabelText("Something only the owner knows"), { target: { value: " A dog photo inside " } });
  fireEvent.change(screen.getByLabelText(/Reward for the finder/), { target: { value: "40" } });
  fireEvent.click(screen.getByRole("button", { name: "Send to the finder" }));

  expect(await screen.findByText("Chat page")).toBeTruthy();
  expect(api.createClaim).toHaveBeenCalledWith("p1", { details: "A dog photo inside", reward: 40 });
});

test("a refused claim shows why and keeps the text", async () => {
  api.createClaim.mockRejectedValue({ response: { data: { detail: "You have already claimed this item." } } });
  show(<ClaimForm postId="p1" />);

  const details = screen.getByLabelText("Something only the owner knows") as HTMLTextAreaElement;
  fireEvent.change(details, { target: { value: "A dog photo inside" } });
  fireEvent.click(screen.getByRole("button", { name: "Send to the finder" }));

  expect((await screen.findByRole("alert")).textContent).toBe("You have already claimed this item.");
  expect(details.value).toBe("A dog photo inside");
  expect(api.createClaim).toHaveBeenCalledWith("p1", { details: "A dog photo inside", reward: null });
});

test("the finder sees every claim with its description, offer and chat", () => {
  show(<ClaimList claims={[claim]} />);

  expect(screen.getByText("There is a dog photo inside")).toBeTruthy();
  expect(screen.getByText("Offers 40 ₼")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Open chat" }).getAttribute("href")).toBe("/en/chats/chat1");
});

test("the finder can confirm the owner in the chat", async () => {
  const accepted = { ...claim, status: 1 };
  api.answerClaim.mockResolvedValue(accepted);
  const onChange = vi.fn();
  show(<ClaimBar claim={claim} otherName="Aylin" isClaimant={false} onChange={onChange} />);

  expect(screen.getByText(/Aylin says this is theirs/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "It's theirs" }));

  await waitFor(() => expect(onChange).toHaveBeenCalledWith(accepted));
  expect(api.answerClaim).toHaveBeenCalledWith("c1", 1);
});

test("the finder can change the answer", () => {
  show(<ClaimBar claim={{ ...claim, status: 1 }} otherName="Aylin" isClaimant={false} onChange={() => {}} />);

  expect(screen.queryByRole("button", { name: "It's theirs" })).toBeNull();
  expect(screen.getByRole("button", { name: "Not theirs" })).toBeTruthy();
});

test("the person who claimed sees the answer but cannot give it", () => {
  show(<ClaimBar claim={{ ...claim, status: 1 }} otherName="Rauf" isClaimant onChange={() => {}} />);

  expect(screen.getByText(/Rauf confirmed that this is yours/)).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});

import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import i18n from "../../i18n";
import type { MapPost } from "../../types/post";
import MapView from "./MapView";
import PlacePicker from "./PlacePicker";
import PostsMap from "./PostsMap";

beforeEach(() => i18n.changeLanguage("en"));
afterEach(cleanup);

const post: MapPost = {
  id: "1", slug: "keys", title: "Keys", type: 1, location: "28 May", reward: null, latitude: 40.379, longitude: 49.849,
};

test("clicking the map picks a point there", () => {
  const onPick = vi.fn();
  render(<MapView label="Map" onPick={onPick} />);

  fireEvent.click(screen.getByRole("region", { name: "Map" }).firstElementChild!, { clientX: 0, clientY: 0 });

  expect(onPick).toHaveBeenCalledOnce();
  const { latitude, longitude } = onPick.mock.calls[0][0];
  expect(latitude).toBeCloseTo(40.4, 0);
  expect(longitude).toBeCloseTo(49.9, 0);
});

test("the map always credits OpenStreetMap", () => {
  render(<MapView label="Map" />);

  expect(screen.getByRole("link", { name: "OpenStreetMap" }).getAttribute("href")).toBe("https://www.openstreetmap.org/copyright");
});

test("a place is optional and can be removed again", async () => {
  const onChange = vi.fn();
  const { rerender } = render(<PlacePicker value={null} onChange={onChange} />);
  expect(screen.queryByRole("region")).toBeNull();
  expect(screen.queryByRole("button", { name: "Remove from the map" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Mark on the map" }));
  expect(await screen.findByRole("region", { name: "Map" })).toBeTruthy();

  rerender(<PlacePicker value={{ latitude: 40.379, longitude: 49.849 }} onChange={onChange} />);
  fireEvent.click(screen.getByRole("button", { name: "Remove from the map" }));
  expect(onChange).toHaveBeenCalledWith(null);
});

test("posts at the same point share one marker, which opens their list", async () => {
  const posts = [post, { ...post, id: "2", slug: "wallet", title: "Wallet" }, { ...post, id: "3", title: "Far", latitude: 40.5 }];
  render(
    <MemoryRouter initialEntries={["/en"]}>
      <Routes><Route path="/:lang" element={<PostsMap posts={posts} totalCount={5} />} /></Routes>
    </MemoryRouter>
  );

  const shared = await screen.findByRole("button", { name: "Keys, Wallet" });
  expect(shared.textContent).toBe("2");
  expect(screen.getByRole("button", { name: "Far" })).toBeTruthy();
  expect(screen.getByText("3 of 5 posts have a place on the map.")).toBeTruthy();

  fireEvent.click(shared);

  expect(screen.getByRole("link", { name: /Wallet/ }).getAttribute("href")).toBe("/en/posts/wallet");
  expect(screen.getByRole("link", { name: /Keys/ })).toBeTruthy();
  expect(screen.queryByRole("link", { name: /Far/ })).toBeNull();
});

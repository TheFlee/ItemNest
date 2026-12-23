import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { ChatMessageItem } from "../types/chat";
import { getChatMessages } from "../api/chatApi";
import { useChat } from "./useChat";

// Stands in for the SignalR connection, which needs a server.
class FakeConnection {
  state = "Disconnected";
  handlers: Record<string, (arg: unknown) => void> = {};
  invoke = vi.fn(async (...args: unknown[]) => void args);
  stop = vi.fn(async () => {});
  start = vi.fn(async () => {
    this.state = "Connected";
  });
  reconnecting = () => {};
  reconnected = () => {};
  on(name: string, handler: (arg: unknown) => void) {
    this.handlers[name] = handler;
  }
  onreconnecting(callback: () => void) {
    this.reconnecting = callback;
  }
  onreconnected(callback: () => void) {
    this.reconnected = callback;
  }
}

let connection: FakeConnection;

vi.mock("@microsoft/signalr", () => ({
  HubConnectionState: { Connected: "Connected" },
  HubConnectionBuilder: class {
    withUrl() {
      return this;
    }
    withAutomaticReconnect() {
      return this;
    }
    build() {
      return connection;
    }
  },
}));

vi.mock("../api/chatApi", () => ({ getChatMessages: vi.fn() }));

function message(id: string, senderId = "other"): ChatMessageItem {
  return { id, chatId: "chat", senderId, senderFullName: "", content: id, sentAt: "", isRead: false };
}

function serverHas(...items: ChatMessageItem[]) {
  vi.mocked(getChatMessages).mockResolvedValue({
    items, pageNumber: 1, pageSize: 50, totalCount: items.length, totalPages: 1,
  });
}

function callsTo(method: string) {
  return connection.invoke.mock.calls.filter(([name]) => name === method).length;
}

async function openChat() {
  const { result } = renderHook(() => useChat("chat", "token", "me"));
  await waitFor(() => expect(result.current.isConnected).toBe(true));
  await waitFor(() => expect(callsTo("MarkRead")).toBe(1));
  return result;
}

beforeEach(() => {
  vi.stubEnv("VITE_API_BASE_URL", "/api");
  connection = new FakeConnection();
  serverHas(message("1"));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

test("rejoins the chat and loads missed messages after a reconnect", async () => {
  const result = await openChat();

  act(() => connection.reconnecting());
  expect(result.current.isConnected).toBe(false);

  serverHas(message("1"), message("missed"));
  act(() => connection.reconnected());

  await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(["1", "missed"]));
  expect(callsTo("JoinChat")).toBe(2);
  expect(result.current.isConnected).toBe(true);
});

test("sending while disconnected fails instead of dropping the message", async () => {
  const result = await openChat();
  connection.state = "Reconnecting";

  await expect(result.current.sendMessage("hello")).rejects.toThrow();
});

test("marks messages from the other person as read while the chat is open", async () => {
  const result = await openChat();

  act(() => connection.handlers.ReceiveMessage(message("2")));

  await waitFor(() => expect(callsTo("MarkRead")).toBe(2));
  expect(result.current.messages.map((m) => m.id)).toEqual(["1", "2"]);
});

test("does not mark as read for the user's own messages", async () => {
  await openChat();

  act(() => connection.handlers.ReceiveMessage(message("2", "me")));

  expect(callsTo("MarkRead")).toBe(1);
});

test("keeps a message that arrives while history is loading", async () => {
  vi.mocked(getChatMessages).mockImplementation(async () => {
    act(() => connection.handlers.ReceiveMessage(message("live")));
    return { items: [message("1")], pageNumber: 1, pageSize: 50, totalCount: 1, totalPages: 1 };
  });
  const { result } = renderHook(() => useChat("chat", "token", "me"));

  await waitFor(() => expect(result.current.messages.map((m) => m.id)).toEqual(["1", "live"]));
});

test("retries when the first connection attempt fails", async () => {
  vi.useFakeTimers();
  connection.start.mockRejectedValueOnce(new Error("offline"));
  const { result } = renderHook(() => useChat("chat", "token", "me"));

  await act(() => vi.advanceTimersByTimeAsync(5000));

  expect(connection.start).toHaveBeenCalledTimes(2);
  expect(result.current.isConnected).toBe(true);
});

import { useCallback, useEffect, useRef, useState } from 'react';
import * as signalR from '@microsoft/signalr';
import type { ChatMessageItem } from '../types/chat';
import type { Claim } from '../types/claim';
import { getChatMessages } from '../api/chatApi';

function retryDelay(attempt: number): number {
  return Math.min(1000 * 2 ** attempt, 30_000);
}

/** Adds loaded history to messages that arrived live, without duplicates, oldest first. */
function mergeMessages(history: ChatMessageItem[], live: ChatMessageItem[]): ChatMessageItem[] {
  const known = new Set(history.map((m) => m.id));
  return [...history, ...live.filter((m) => !known.has(m.id))].sort(
    (a, b) => Date.parse(a.sentAt) - Date.parse(b.sentAt) || 0
  );
}

export function useChat(chatId: string, token: string | null, currentUserId: string | undefined) {
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [changedClaim, setChangedClaim] = useState<Claim | null>(null);
  const connectionRef = useRef<signalR.HubConnection | null>(null);

  useEffect(() => {
    if (!token || !chatId) return;

    let disposed = false;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const baseUrl = import.meta.env.VITE_API_BASE_URL.replace(/\/api\/?$/, '');

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(`${baseUrl}/hubs/chat`, {
        accessTokenFactory: () => token,
      })
      .withAutomaticReconnect({
        nextRetryDelayInMilliseconds: ({ previousRetryCount }) => retryDelay(previousRetryCount),
      })
      .build();

    connection.on('ReceiveMessage', (message: ChatMessageItem) => {
      setMessages((prev) => mergeMessages(prev, [message]));

      if (message.senderId !== currentUserId) {
        connection.invoke('MarkRead', chatId).catch(console.error);
      }
    });

    connection.on('ClaimChanged', setChangedClaim);

    connection.on('MessagesRead', () => {
      setMessages((prev) => prev.map((m) => ({ ...m, isRead: true })));
    });

    // The server forgets which chats a connection joined, so this also runs after every reconnect.
    const openChat = async () => {
      await connection.invoke('JoinChat', chatId);
      if (disposed) return;
      setIsConnected(true);

      const history = await getChatMessages(chatId);
      if (disposed) return;
      setMessages((prev) => mergeMessages(history.items, prev));

      await connection.invoke('MarkRead', chatId);
    };

    const start = async (attempt = 0) => {
      try {
        await connection.start();
      } catch (error) {
        if (disposed) return;
        console.error(error);
        retryTimer = setTimeout(() => void start(attempt + 1), retryDelay(attempt));
        return;
      }

      if (!disposed) await openChat().catch(console.error);
    };

    connection.onreconnecting(() => setIsConnected(false));
    connection.onreconnected(() => {
      openChat().catch(console.error);
    });

    connectionRef.current = connection;
    void start();

    return () => {
      disposed = true;
      clearTimeout(retryTimer);
      connection.stop().catch(console.error);
      setIsConnected(false);
      setMessages([]);
      setChangedClaim(null);
    };
  }, [chatId, token, currentUserId]);

  /** Rejects when the message was not sent, so the caller can keep the text. */
  const sendMessage = useCallback(
    async (content: string) => {
      const connection = connectionRef.current;
      if (connection?.state !== signalR.HubConnectionState.Connected) {
        throw new Error('Chat is not connected.');
      }
      await connection.invoke('SendMessage', chatId, content);
    },
    [chatId]
  );

  return { messages, isConnected, sendMessage, changedClaim, setChangedClaim };
}

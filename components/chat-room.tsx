"use client";

import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import {
  type FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";

export type ChatMessage = {
  id: number;
  match_id: number;
  sender_id: string;
  content: string;
  created_at: string;
};

type OtherUser = {
  username: string;
  city: string;
  avatarUrl: string;
};

type ChatRoomProps = {
  matchId: number;
  currentUserId: string;
  otherUser: OtherUser;
  initialMessages: ChatMessage[];
};

export function ChatRoom({
  matchId,
  currentUserId,
  otherUser,
  initialMessages,
}: ChatRoomProps) {
  const [messages, setMessages] =
    useState<ChatMessage[]>(initialMessages);

  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`match-messages-${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `match_id=eq.${matchId}`,
        },
        (payload) => {
          const newMessage = payload.new as ChatMessage;

          setMessages((currentMessages) => {
            const alreadyExists = currentMessages.some(
              (message) => message.id === newMessage.id,
            );

            if (alreadyExists) {
              return currentMessages;
            }

            return [...currentMessages, newMessage];
          });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [matchId]);

  const handleSend = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    const trimmedContent = content.trim();

    if (!trimmedContent || isSending) {
      return;
    }

    setError(null);
    setIsSending(true);

    const supabase = createClient();

    const { data, error: insertError } = await supabase
      .from("messages")
      .insert({
        match_id: matchId,
        sender_id: currentUserId,
        content: trimmedContent,
      })
      .select(
        "id, match_id, sender_id, content, created_at",
      )
      .single();

    if (insertError) {
      setError(insertError.message);
      setIsSending(false);
      return;
    }

    const sentMessage = data as ChatMessage;

    setMessages((currentMessages) => {
      const alreadyExists = currentMessages.some(
        (message) => message.id === sentMessage.id,
      );

      if (alreadyExists) {
        return currentMessages;
      }

      return [...currentMessages, sentMessage];
    });

    setContent("");
    setIsSending(false);
  };

  return (
    <section className="mx-auto max-w-3xl">
      <div className="flex h-[calc(100vh-10rem)] min-h-[520px] max-h-[800px] flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-[#101010]">
        <header className="flex items-center gap-4 border-b border-white/10 p-5">
          <Link
            href="/protected/matches"
            aria-label="Back to matches"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-xl transition hover:bg-white/10"
          >
            ←
          </Link>

          <div
            className="h-12 w-12 shrink-0 rounded-full border border-white/15 bg-white/10 bg-cover bg-center"
            style={{
              backgroundImage: otherUser.avatarUrl
                ? `url("${otherUser.avatarUrl}")`
                : undefined,
            }}
          >
            {!otherUser.avatarUrl && (
              <div className="flex h-full items-center justify-center font-black text-white/30">
                {otherUser.username.charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          <div className="min-w-0">
            <h1 className="truncate text-lg font-black">
              @{otherUser.username}
            </h1>

            <p className="truncate text-sm text-[#3b82f6]">
              {otherUser.city}
            </p>
          </div>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-7">
          {messages.length === 0 && (
            <div className="flex h-full items-center justify-center">
              <div className="max-w-sm text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#a855f7]/15 text-2xl">
                  ♥
                </div>

                <h2 className="mt-5 text-xl font-black">
                  You matched!
                </h2>

                <p className="mt-2 text-sm leading-6 text-white/45">
                  Say hello and ask which bucket-list goal
                  you should complete together first.
                </p>
              </div>
            </div>
          )}

          {messages.map((message) => {
            const isMine =
              message.sender_id === currentUserId;

            return (
              <div
                key={message.id}
                className={`flex ${
                  isMine
                    ? "justify-end"
                    : "justify-start"
                }`}
              >
                <div
                  className={
                    isMine
                      ? "max-w-[82%] rounded-3xl rounded-br-md bg-gradient-to-br from-[#8b5cf6] to-[#2563eb] px-5 py-3"
                      : "max-w-[82%] rounded-3xl rounded-bl-md border border-white/10 bg-white/[0.07] px-5 py-3"
                  }
                >
                  <p className="mb-1 text-xs font-bold text-white/60">
                    {isMine
                      ? "You"
                      : `@${otherUser.username}`}
                  </p>

                  <p className="whitespace-pre-wrap break-words leading-6">
                    {message.content}
                  </p>
                </div>
              </div>
            );
          })}

          <div ref={bottomRef} />
        </div>

        <div className="border-t border-white/10 p-4 sm:p-5">
          {error && (
            <p className="mb-3 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-200">
              {error}
            </p>
          )}

          <form
            onSubmit={handleSend}
            className="flex items-end gap-3"
          >
            <textarea
              value={content}
              onChange={(event) =>
                setContent(event.target.value)
              }
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey
                ) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              maxLength={2000}
              rows={1}
              placeholder="Send a message..."
              className="max-h-32 min-h-12 flex-1 resize-none rounded-2xl border border-white/10 bg-black/40 px-4 py-3 outline-none transition focus:border-[#a855f7]"
            />

            <button
              type="submit"
              disabled={
                isSending || content.trim().length === 0
              }
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#a855f7] to-[#2563eb] text-xl font-black transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Send message"
            >
              {isSending ? "…" : "↑"}
            </button>
          </form>

          <p className="mt-2 text-right text-xs text-white/30">
            Enter to send · Shift + Enter for a new line
          </p>
        </div>
      </div>
    </section>
  );
}
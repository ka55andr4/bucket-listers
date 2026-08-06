import {
  ChatRoom,
  type ChatMessage,
} from "@/components/chat-room";
import { createClient } from "@/lib/supabase/server";
import { notFound, redirect } from "next/navigation";

export const instant = false;

type MatchChatPageProps = {
  params: Promise<{
    matchId: string;
  }>;
};

type MatchRow = {
  id: number;
  user_one: string;
  user_two: string;
};

export default async function MatchChatPage({
  params,
}: MatchChatPageProps) {
  const { matchId: matchIdText } = await params;
  const matchId = Number(matchIdText);

  if (!Number.isSafeInteger(matchId) || matchId < 1) {
    notFound();
  }

  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/auth/login");
  }

  const { data: matchData, error: matchError } =
    await supabase
      .from("matches")
      .select("id, user_one, user_two")
      .eq("id", matchId)
      .maybeSingle();

  if (matchError) {
    throw new Error(matchError.message);
  }

  if (!matchData) {
    notFound();
  }

  const match = matchData as MatchRow;

  const otherUserId =
    match.user_one === user.id
      ? match.user_two
      : match.user_one;

  const [profileResult, messageResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("username, city, avatar_url")
      .eq("id", otherUserId)
      .maybeSingle(),

    supabase
      .from("messages")
      .select(
        "id, match_id, sender_id, content, created_at",
      )
      .eq("match_id", matchId)
      .order("created_at", { ascending: true }),
  ]);

  if (profileResult.error) {
    throw new Error(profileResult.error.message);
  }

  if (messageResult.error) {
    throw new Error(messageResult.error.message);
  }

  if (!profileResult.data) {
    notFound();
  }

  return (
    <ChatRoom
      matchId={matchId}
      currentUserId={user.id}
      otherUser={{
        username: profileResult.data.username,
        city: profileResult.data.city,
        avatarUrl:
          profileResult.data.avatar_url ?? "",
      }}
      initialMessages={
        (messageResult.data ?? []) as ChatMessage[]
      }
    />
  );
}
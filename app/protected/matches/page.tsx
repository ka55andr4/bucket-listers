import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";

export const instant = false;

type MatchRow = {
  id: number;
  user_one: string;
  user_two: string;
  created_at: string;
};

type ProfileRow = {
  id: string;
  username: string;
  city: string;
  bio: string;
  avatar_url: string | null;
};

type UserBucketRow = {
  user_id: string;
  bucket_item_id: number;
};

export default async function MatchesPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/auth/login");
  }

  const { data: currentProfile, error: currentProfileError } =
    await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

  if (currentProfileError) {
    throw new Error(currentProfileError.message);
  }

  if (!currentProfile) {
    redirect("/onboarding");
  }

  const { data: matchData, error: matchError } = await supabase
    .from("matches")
    .select("id, user_one, user_two, created_at")
    .or(`user_one.eq.${user.id},user_two.eq.${user.id}`)
    .order("created_at", { ascending: false });

  if (matchError) {
    throw new Error(matchError.message);
  }

  const matches = (matchData ?? []) as MatchRow[];

  if (matches.length === 0) {
    return (
      <section className="mx-auto flex min-h-[65vh] max-w-xl items-center justify-center">
        <div className="w-full rounded-[2rem] border border-white/10 bg-white/[0.04] p-10 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#2563eb] text-3xl">
            ♥
          </div>

          <h1 className="mt-6 text-3xl font-black">
            No matches yet
          </h1>

          <p className="mt-3 text-white/55">
            When you and another person heart each other,
            they&apos;ll appear here.
          </p>

          <Link
            href="/protected/explore"
            className="mt-7 inline-block rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#2563eb] px-7 py-3 font-black transition hover:scale-105"
          >
            Start exploring
          </Link>
        </div>
      </section>
    );
  }

  const otherUserIds = [
    ...new Set(
      matches.map((match) =>
        match.user_one === user.id
          ? match.user_two
          : match.user_one,
      ),
    ),
  ];

  const [
    profileResult,
    currentBucketResult,
    otherBucketResult,
  ] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, username, city, bio, avatar_url")
      .in("id", otherUserIds),

    supabase
      .from("user_bucket_items")
      .select("bucket_item_id")
      .eq("user_id", user.id),

    supabase
      .from("user_bucket_items")
      .select("user_id, bucket_item_id")
      .in("user_id", otherUserIds),
  ]);

  if (profileResult.error) {
    throw new Error(profileResult.error.message);
  }

  if (currentBucketResult.error) {
    throw new Error(currentBucketResult.error.message);
  }

  if (otherBucketResult.error) {
    throw new Error(otherBucketResult.error.message);
  }

  const profiles = (profileResult.data ?? []) as ProfileRow[];

  const otherBucketRows = (
    otherBucketResult.data ?? []
  ) as UserBucketRow[];

  const profileMap = new Map(
    profiles.map((profile) => [profile.id, profile]),
  );

  const currentBucketIds = new Set(
    (currentBucketResult.data ?? []).map(
      (item) => item.bucket_item_id,
    ),
  );

  const sharedGoalCounts = new Map<string, number>();

  for (const row of otherBucketRows) {
    if (currentBucketIds.has(row.bucket_item_id)) {
      sharedGoalCounts.set(
        row.user_id,
        (sharedGoalCounts.get(row.user_id) ?? 0) + 1,
      );
    }
  }

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-9">
        <p className="font-bold uppercase tracking-[0.2em] text-[#a855f7]">
          Matches
        </p>

        <h1 className="mt-2 text-4xl font-black">
          Your adventure partners
        </h1>

        <p className="mt-3 text-white/50">
          Start a conversation and turn a shared goal into a
          real plan.
        </p>
      </header>

      <div className="space-y-4">
        {matches.map((match) => {
          const otherUserId =
            match.user_one === user.id
              ? match.user_two
              : match.user_one;

          const profile = profileMap.get(otherUserId);

          if (!profile) {
            return null;
          }

          const sharedGoalCount =
            sharedGoalCounts.get(otherUserId) ?? 0;

          return (
            <article
              key={match.id}
              className="flex flex-col gap-5 rounded-3xl border border-white/10 bg-white/[0.04] p-5 transition hover:border-[#a855f7]/40 sm:flex-row sm:items-center"
            >
              <div
                className="h-24 w-24 shrink-0 rounded-3xl border border-white/15 bg-white/10 bg-cover bg-center"
                style={{
                  backgroundImage: profile.avatar_url
                    ? `url("${profile.avatar_url}")`
                    : undefined,
                }}
              >
                {!profile.avatar_url && (
                  <div className="flex h-full items-center justify-center text-3xl font-black text-white/30">
                    {profile.username.charAt(0).toUpperCase()}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="truncate text-2xl font-black">
                  @{profile.username}
                </h2>

                <p className="mt-1 font-bold text-[#3b82f6]">
                  {profile.city}
                </p>

                <p className="mt-2 line-clamp-1 text-sm text-white/50">
                  {profile.bio || "No bio added yet."}
                </p>

                <p className="mt-3 text-sm font-bold text-[#facc15]">
                  {sharedGoalCount} shared{" "}
                  {sharedGoalCount === 1 ? "goal" : "goals"}
                </p>
              </div>

              <Link
                href={`/protected/matches/${match.id}`}
                className="shrink-0 rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#2563eb] px-6 py-3 text-center font-black transition hover:scale-105"
              >
                Chat
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
"use client";

import { createClient } from "@/lib/supabase/client";
import { useState } from "react";

export type BucketGoal = {
  id: number;
  title: string;
  category: string;
};

export type ExploreProfile = {
  id: string;
  username: string;
  city: string;
  bio: string;
  avatarUrl: string;
  commonGoals: BucketGoal[];
  otherGoals: BucketGoal[];
};

type ExploreDeckProps = {
  currentUserId: string;
  initialProfiles: ExploreProfile[];
};

type MatchNotice = {
  username: string;
  avatarUrl: string;
};

export function ExploreDeck({
  currentUserId,
  initialProfiles,
}: ExploreDeckProps) {
  const [profiles, setProfiles] =
    useState<ExploreProfile[]>(initialProfiles);

  const [direction, setDirection] = useState<
    "left" | "right" | null
  >(null);

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [match, setMatch] = useState<MatchNotice | null>(null);

  const currentProfile = profiles[0];

  const removeCurrentProfile = () => {
    setProfiles((currentProfiles) =>
      currentProfiles.slice(1),
    );

    setDirection(null);
  };

  const handleSwipe = async (liked: boolean) => {
    if (!currentProfile || isSaving) {
      return;
    }

    setError(null);
    setIsSaving(true);
    setDirection(liked ? "right" : "left");

    const supabase = createClient();

    try {
      const { error: swipeError } = await supabase
        .from("swipes")
        .upsert(
          {
            swiper_id: currentUserId,
            swiped_id: currentProfile.id,
            liked,
          },
          {
            onConflict: "swiper_id,swiped_id",
          },
        );

      if (swipeError) {
        throw swipeError;
      }

      if (liked) {
        const [userOne, userTwo] = [
          currentUserId,
          currentProfile.id,
        ].sort();

        const { data: existingMatch, error: matchError } =
          await supabase
            .from("matches")
            .select("id")
            .eq("user_one", userOne)
            .eq("user_two", userTwo)
            .maybeSingle();

        if (matchError) {
          throw matchError;
        }

        if (existingMatch) {
          setDirection(null);

          setMatch({
            username: currentProfile.username,
            avatarUrl: currentProfile.avatarUrl,
          });

          return;
        }
      }

      await new Promise((resolve) =>
        window.setTimeout(resolve, 250),
      );

      removeCurrentProfile();
    } catch (caughtError: unknown) {
      setDirection(null);

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong while saving your swipe.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const continueAfterMatch = () => {
    setMatch(null);
    removeCurrentProfile();
  };

  if (!currentProfile) {
    return (
      <section className="mx-auto flex min-h-[65vh] max-w-xl items-center justify-center">
        <div className="w-full rounded-[2rem] border border-white/10 bg-white/[0.04] p-10 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#8b5cf6] to-[#2563eb] text-3xl">
            ✓
          </div>

          <h1 className="mt-6 text-3xl font-black">
            You&apos;re all caught up
          </h1>

          <p className="mt-3 text-white/55">
            There are no new profiles to explore right now.
            New people will appear here when they join.
          </p>
        </div>
      </section>
    );
  }

  const cardMovement =
    direction === "left"
      ? "-translate-x-[120%] -rotate-12 opacity-0"
      : direction === "right"
        ? "translate-x-[120%] rotate-12 opacity-0"
        : "translate-x-0 rotate-0 opacity-100";

  return (
    <>
      <section className="mx-auto max-w-lg">
        <header className="mb-7 text-center">
          <p className="font-bold uppercase tracking-[0.2em] text-[#a855f7]">
            Explore
          </p>

          <h1 className="mt-2 text-4xl font-black">
            Find your adventure partner
          </h1>

          <p className="mt-3 text-sm text-white/50">
            Heart someone you want to complete bucket-list
            goals with.
          </p>
        </header>

        {error && (
          <p className="mb-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </p>
        )}

        <article
          className={`overflow-hidden rounded-[2rem] border border-white/15 bg-[#111111] shadow-2xl transition-all duration-300 ${cardMovement}`}
        >
          <div
            className="relative h-[430px] bg-white/5 bg-cover bg-center"
            style={{
              backgroundImage: currentProfile.avatarUrl
                ? `url("${currentProfile.avatarUrl}")`
                : undefined,
            }}
          >
            {!currentProfile.avatarUrl && (
              <div className="flex h-full items-center justify-center text-8xl font-black text-white/20">
                {currentProfile.username
                  .charAt(0)
                  .toUpperCase()}
              </div>
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-7">
              <h2 className="text-4xl font-black">
                @{currentProfile.username}
              </h2>

              <p className="mt-2 font-bold text-[#3b82f6]">
                {currentProfile.city}
              </p>
            </div>
          </div>

          <div className="p-7">
            <p className="leading-7 text-white/65">
              {currentProfile.bio || "No bio added yet."}
            </p>

            <div className="mt-7">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-black text-[#facc15]">
                  Goals you have in common
                </h3>

                <span className="rounded-full bg-[#facc15]/15 px-3 py-1 text-xs font-black text-[#facc15]">
                  {currentProfile.commonGoals.length}
                </span>
              </div>

              {currentProfile.commonGoals.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {currentProfile.commonGoals.map((goal) => (
                    <span
                      key={goal.id}
                      className="rounded-full border border-[#a855f7]/60 bg-[#a855f7]/15 px-3 py-2 text-sm font-semibold text-purple-100"
                    >
                      {goal.title}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-white/40">
                  No shared goals yet, but you might like
                  something else on their list.
                </p>
              )}
            </div>

            <div className="mt-7">
              <h3 className="font-black text-white/55">
                Also on their bucket list
              </h3>

              <div className="mt-4 flex flex-wrap gap-2">
                {currentProfile.otherGoals.map((goal) => (
                  <span
                    key={goal.id}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/60"
                  >
                    {goal.title}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-9 flex items-center justify-center gap-7">
              <button
                type="button"
                onClick={() => handleSwipe(false)}
                disabled={isSaving}
                aria-label={`Pass on ${currentProfile.username}`}
                className="flex h-16 w-16 items-center justify-center rounded-full border border-white/15 bg-white/5 text-4xl font-light text-white/65 transition hover:scale-110 hover:border-red-400/60 hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ×
              </button>

              <button
                type="button"
                onClick={() => handleSwipe(true)}
                disabled={isSaving}
                aria-label={`Heart ${currentProfile.username}`}
                className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#a855f7] to-[#2563eb] text-3xl shadow-[0_0_35px_rgba(124,58,237,0.45)] transition hover:scale-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                ♥
              </button>
            </div>
          </div>
        </article>
      </section>

      {match && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 px-5 backdrop-blur-md">
          <div className="w-full max-w-md rounded-[2rem] border border-[#a855f7]/40 bg-[#111111] p-8 text-center shadow-[0_0_80px_rgba(124,58,237,0.3)]">
            <p className="font-black uppercase tracking-[0.25em] text-[#facc15]">
              It&apos;s a match
            </p>

            <div
              className="mx-auto mt-7 h-36 w-36 rounded-full border-4 border-[#a855f7] bg-white/10 bg-cover bg-center"
              style={{
                backgroundImage: match.avatarUrl
                  ? `url("${match.avatarUrl}")`
                  : undefined,
              }}
            />

            <h2 className="mt-6 text-4xl font-black">
              You and @{match.username} liked each other!
            </h2>

            <p className="mt-4 text-white/55">
              You&apos;ll be able to start talking from your
              Matches page.
            </p>

            <button
              type="button"
              onClick={continueAfterMatch}
              className="mt-8 w-full rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#2563eb] px-6 py-4 font-black transition hover:scale-[1.02]"
            >
              Continue exploring
            </button>
          </div>
        </div>
      )}
    </>
  );
}
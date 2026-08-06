import Link from "next/link";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function ProtectedPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/auth/login");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("username, city, bio, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  if (!profile) {
    redirect("/onboarding");
  }

  const { count: bucketItemCount } = await supabase
    .from("user_bucket_items")
    .select("*", {
      count: "exact",
      head: true,
    })
    .eq("user_id", user.id);

  return (
    <section className="w-full">
      <div className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-7 sm:p-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="font-bold uppercase tracking-[0.2em] text-[#a855f7]">
            Your profile
          </p>

          <Link
            href="/protected/edit-profile"
            className="w-fit rounded-full border border-white/15 bg-white/5 px-5 py-2 text-sm font-black text-white/70 transition hover:border-[#a855f7]/50 hover:bg-[#a855f7]/10 hover:text-white"
          >
            Edit profile
          </Link>
        </div>

        <div className="mt-7 flex flex-col gap-6 sm:flex-row sm:items-center">
          <div
            className="h-32 w-32 shrink-0 rounded-3xl border border-white/15 bg-white/10 bg-cover bg-center"
            style={{
              backgroundImage: profile.avatar_url
                ? `url("${profile.avatar_url}")`
                : undefined,
            }}
          />

          <div className="min-w-0">
            <h1 className="break-words text-4xl font-black sm:text-5xl">
              @{profile.username}
            </h1>

            <p className="mt-2 font-semibold text-[#3b82f6]">
              {profile.city}
            </p>

            <p className="mt-4 max-w-xl text-white/60">
              {profile.bio || "No bio added yet."}
            </p>

            <p className="mt-4 font-bold text-[#facc15]">
              {bucketItemCount ?? 0} bucket-list goals
            </p>
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-[#a855f7]/30 bg-[#a855f7]/10 p-5">
          <h2 className="font-black">
            Ready to start checking things off?
          </h2>

          <p className="mt-2 text-sm text-white/55">
            Explore people who share your goals or continue a
            conversation with one of your matches.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/protected/explore"
              className="rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#2563eb] px-5 py-3 text-sm font-black transition hover:scale-105"
            >
              Explore profiles
            </Link>

            <Link
              href="/protected/matches"
              className="rounded-full border border-white/15 bg-white/5 px-5 py-3 text-sm font-black transition hover:bg-white/10"
            >
              View matches
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
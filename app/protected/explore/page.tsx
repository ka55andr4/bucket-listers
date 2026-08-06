import {
  ExploreDeck,
  type BucketGoal,
  type ExploreProfile,
} from "@/components/explore-deck";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const instant = false;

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

type BucketItemRow = {
  id: number;
  title: string;
  category: string;
};

export default async function ExplorePage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/auth/login");
  }

  const { data: currentProfile, error: profileError } =
    await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  if (!currentProfile) {
    redirect("/onboarding");
  }

  const [
    currentBucketResult,
    swipeResult,
    profileResult,
    bucketItemResult,
  ] = await Promise.all([
    supabase
      .from("user_bucket_items")
      .select("bucket_item_id")
      .eq("user_id", user.id),

    supabase
      .from("swipes")
      .select("swiped_id")
      .eq("swiper_id", user.id),

    supabase
      .from("profiles")
      .select("id, username, city, bio, avatar_url")
      .neq("id", user.id)
      .order("created_at", { ascending: false }),

    supabase
      .from("bucket_items")
      .select("id, title, category"),
  ]);

  if (currentBucketResult.error) {
    throw new Error(currentBucketResult.error.message);
  }

  if (swipeResult.error) {
    throw new Error(swipeResult.error.message);
  }

  if (profileResult.error) {
    throw new Error(profileResult.error.message);
  }

  if (bucketItemResult.error) {
    throw new Error(bucketItemResult.error.message);
  }

  const currentBucketIds = new Set(
    (currentBucketResult.data ?? []).map(
      (row) => row.bucket_item_id,
    ),
  );

  const alreadySwipedIds = new Set(
    (swipeResult.data ?? []).map((row) => row.swiped_id),
  );

  const candidateProfiles = (
    (profileResult.data ?? []) as ProfileRow[]
  ).filter((profile) => !alreadySwipedIds.has(profile.id));

  const candidateIds = candidateProfiles.map(
    (profile) => profile.id,
  );

  let candidateBucketRows: UserBucketRow[] = [];

  if (candidateIds.length > 0) {
    const { data, error } = await supabase
      .from("user_bucket_items")
      .select("user_id, bucket_item_id")
      .in("user_id", candidateIds);

    if (error) {
      throw new Error(error.message);
    }

    candidateBucketRows = (data ?? []) as UserBucketRow[];
  }

  const bucketItems = (
    bucketItemResult.data ?? []
  ) as BucketItemRow[];

  const bucketItemMap = new Map(
    bucketItems.map((item) => [item.id, item]),
  );

  const exploreProfiles: ExploreProfile[] =
    candidateProfiles.map((profile) => {
      const selectedGoalIds = candidateBucketRows
        .filter((row) => row.user_id === profile.id)
        .map((row) => row.bucket_item_id);

      const goals = selectedGoalIds
        .map((goalId) => {
          const item = bucketItemMap.get(goalId);

          if (!item) {
            return null;
          }

          return {
            id: item.id,
            title: item.title,
            category: item.category,
          };
        })
        .filter(
          (goal): goal is BucketGoal => goal !== null,
        );

      return {
        id: profile.id,
        username: profile.username,
        city: profile.city,
        bio: profile.bio,
        avatarUrl: profile.avatar_url ?? "",
        commonGoals: goals.filter((goal) =>
          currentBucketIds.has(goal.id),
        ),
        otherGoals: goals.filter(
          (goal) => !currentBucketIds.has(goal.id),
        ),
      };
    });

  return (
    <ExploreDeck
      currentUserId={user.id}
      initialProfiles={exploreProfiles}
    />
  );
}
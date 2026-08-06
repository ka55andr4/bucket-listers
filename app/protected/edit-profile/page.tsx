import {
  EditProfileForm,
  type EditableBucketItem,
} from "@/components/edit-profile-form";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const instant = false;

export default async function EditProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/auth/login");
  }

  const [profileResult, bucketItemsResult, selectedItemsResult] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("username, city, bio, avatar_url")
        .eq("id", user.id)
        .maybeSingle(),

      supabase
        .from("bucket_items")
        .select("id, title, category")
        .order("category")
        .order("title"),

      supabase
        .from("user_bucket_items")
        .select("bucket_item_id")
        .eq("user_id", user.id),
    ]);

  if (profileResult.error) {
    throw new Error(profileResult.error.message);
  }

  if (!profileResult.data) {
    redirect("/onboarding");
  }

  if (bucketItemsResult.error) {
    throw new Error(bucketItemsResult.error.message);
  }

  if (selectedItemsResult.error) {
    throw new Error(selectedItemsResult.error.message);
  }

  const selectedIds = (selectedItemsResult.data ?? []).map(
    (item) => item.bucket_item_id,
  );

  return (
    <EditProfileForm
      profile={{
        username: profileResult.data.username,
        city: profileResult.data.city,
        bio: profileResult.data.bio,
        avatarUrl: profileResult.data.avatar_url ?? "",
      }}
      items={
        (bucketItemsResult.data ?? []) as EditableBucketItem[]
      }
      initialSelectedIds={selectedIds}
    />
  );
}
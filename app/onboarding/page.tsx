import {
  OnboardingForm,
  type BucketItem,
} from "@/components/onboarding-form";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export const instant = false;

export default async function OnboardingPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/auth/login");
  }

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (existingProfile) {
    redirect("/protected");
  }

  const { data: bucketItems, error: bucketItemsError } =
    await supabase
      .from("bucket_items")
      .select("id, title, category")
      .order("category")
      .order("title");

  if (bucketItemsError) {
    throw new Error(bucketItemsError.message);
  }

  return (
    <OnboardingForm
      items={(bucketItems ?? []) as BucketItem[]}
    />
  );
}
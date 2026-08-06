"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  useMemo,
  useState,
  type FormEvent,
} from "react";

export type BucketItem = {
  id: number;
  title: string;
  category: string;
};

type OnboardingFormProps = {
  items: BucketItem[];
};

export function OnboardingForm({
  items,
}: OnboardingFormProps) {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] =
    useState<string | null>(null);
  const [selectedItems, setSelectedItems] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const groupedItems = useMemo(() => {
    return items.reduce<Record<string, BucketItem[]>>(
      (groups, item) => {
        if (!groups[item.category]) {
          groups[item.category] = [];
        }

        groups[item.category].push(item);
        return groups;
      },
      {},
    );
  }, [items]);

  const handleAvatarChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0] ?? null;

    setError(null);
    setAvatar(file);

    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
    } else {
      setAvatarPreview(null);
    }
  };

  const toggleItem = (itemId: number) => {
    setSelectedItems((currentItems) => {
      if (currentItems.includes(itemId)) {
        return currentItems.filter((id) => id !== itemId);
      }

      return [...currentItems, itemId];
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    if (!avatar) {
      setError("Please choose a profile picture.");
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(avatar.type)) {
      setError("Your picture must be a JPG, PNG, or WebP file.");
      return;
    }

    if (avatar.size > 5 * 1024 * 1024) {
      setError("Your profile picture must be smaller than 5 MB.");
      return;
    }

    if (selectedItems.length < 3) {
      setError("Please select at least three bucket-list items.");
      return;
    }

    setIsSaving(true);

    const supabase = createClient();
    let avatarPath: string | null = null;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please log in again.");
      }

      const extension =
        avatar.name.split(".").pop()?.toLowerCase() ?? "jpg";

      avatarPath = `${user.id}/${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(avatarPath, avatar, {
          cacheControl: "3600",
          contentType: avatar.type,
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } = supabase.storage
        .from("avatars")
        .getPublicUrl(avatarPath);

      const { error: onboardingError } = await supabase.rpc(
        "complete_onboarding",
        {
          p_username: username.trim(),
          p_city: city.trim(),
          p_bio: bio.trim(),
          p_avatar_url: publicUrlData.publicUrl,
          p_bucket_item_ids: selectedItems,
        },
      );

      if (onboardingError) {
        await supabase.storage
          .from("avatars")
          .remove([avatarPath]);

        avatarPath = null;

        if (onboardingError.code === "23505") {
          throw new Error(
            "That username is already taken. Please choose another one.",
          );
        }

        throw onboardingError;
      }

      router.push("/protected");
      router.refresh();
    } catch (caughtError: unknown) {
      if (avatarPath) {
        await supabase.storage
          .from("avatars")
          .remove([avatarPath]);
      }

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong while saving your profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#050505] px-5 py-12 text-white">
      <div className="mx-auto max-w-4xl">
        <div className="mb-10">
          <p className="font-bold uppercase tracking-[0.2em] text-[#a855f7]">
            Create your profile
          </p>

          <h1 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
            What&apos;s on your bucket list?
          </h1>

          <p className="mt-4 max-w-2xl text-white/60">
            Tell people a little about yourself and choose the
            experiences you want to complete.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-8"
        >
          <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
            <h2 className="text-2xl font-black">Your profile</h2>

            <div className="mt-7 grid gap-7 md:grid-cols-[180px_1fr]">
              <div>
                <div
                  className="flex aspect-square w-full items-center justify-center rounded-3xl border border-dashed border-white/20 bg-white/5 bg-cover bg-center text-center text-sm text-white/40"
                  style={
                    avatarPreview
                      ? {
                          backgroundImage: `url("${avatarPreview}")`,
                        }
                      : undefined
                  }
                >
                  {!avatarPreview && "Profile picture"}
                </div>

                <label className="mt-4 block cursor-pointer rounded-full border border-[#a855f7]/60 bg-[#a855f7]/15 px-4 py-3 text-center text-sm font-bold text-purple-100 transition hover:bg-[#a855f7]/25">
                  Choose picture

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="hidden"
                    required
                  />
                </label>

                {avatar && (
                  <p className="mt-2 truncate text-center text-xs text-white/40">
                    {avatar.name}
                  </p>
                )}
              </div>

              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="username"
                    className="mb-2 block text-sm font-bold"
                  >
                    Username
                  </label>

                  <input
                    id="username"
                    value={username}
                    onChange={(event) =>
                      setUsername(event.target.value)
                    }
                    minLength={3}
                    maxLength={20}
                    pattern="[A-Za-z0-9_]{3,20}"
                    placeholder="kassandra"
                    className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 outline-none transition focus:border-[#a855f7]"
                    required
                  />

                  <p className="mt-2 text-xs text-white/40">
                    Use 3–20 letters, numbers, or underscores.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="city"
                    className="mb-2 block text-sm font-bold"
                  >
                    City
                  </label>

                  <input
                    id="city"
                    value={city}
                    onChange={(event) =>
                      setCity(event.target.value)
                    }
                    minLength={2}
                    maxLength={100}
                    placeholder="Chicago, IL"
                    className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 outline-none transition focus:border-[#3b82f6]"
                    required
                  />
                </div>

                <div>
                  <div className="mb-2 flex justify-between gap-4">
                    <label
                      htmlFor="bio"
                      className="text-sm font-bold"
                    >
                      Short bio
                    </label>

                    <span className="text-xs text-white/40">
                      {bio.length}/160
                    </span>
                  </div>

                  <textarea
                    id="bio"
                    value={bio}
                    onChange={(event) =>
                      setBio(event.target.value)
                    }
                    maxLength={160}
                    rows={4}
                    placeholder="Always looking for my next adventure..."
                    className="w-full resize-none rounded-2xl border border-white/10 bg-black/40 px-4 py-3 outline-none transition focus:border-[#facc15]"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-black">
                  Choose your goals
                </h2>

                <p className="mt-2 text-white/50">
                  Select at least three. You can add more later.
                </p>
              </div>

              <p className="font-bold text-[#facc15]">
                {selectedItems.length} selected
              </p>
            </div>

            <div className="mt-8 space-y-8">
              {Object.entries(groupedItems).map(
                ([category, categoryItems]) => (
                  <div key={category}>
                    <h3 className="mb-3 font-black text-[#3b82f6]">
                      {category}
                    </h3>

                    <div className="flex flex-wrap gap-3">
                      {categoryItems.map((item) => {
                        const isSelected =
                          selectedItems.includes(item.id);

                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => toggleItem(item.id)}
                            className={
                              isSelected
                                ? "rounded-full border border-[#a855f7] bg-gradient-to-r from-[#7c3aed] to-[#2563eb] px-4 py-2 text-sm font-bold text-white shadow-[0_0_20px_rgba(124,58,237,0.25)]"
                                : "rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/65 transition hover:border-white/30 hover:text-white"
                            }
                          >
                            {isSelected ? "✓ " : ""}
                            {item.title}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ),
              )}
            </div>
          </section>

          {error && (
            <p className="rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full rounded-full bg-gradient-to-r from-[#8b5cf6] via-[#2563eb] to-[#facc15] px-7 py-4 text-lg font-black text-white transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving
              ? "Saving your profile..."
              : "Finish profile"}
          </button>
        </form>
      </div>
    </main>
  );
}
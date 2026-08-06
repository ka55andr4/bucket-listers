"use client";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import {
  type ChangeEvent,
  type FormEvent,
  useMemo,
  useState,
} from "react";

export type EditableBucketItem = {
  id: number;
  title: string;
  category: string;
};

export type EditableProfile = {
  username: string;
  city: string;
  bio: string;
  avatarUrl: string;
};

type EditProfileFormProps = {
  profile: EditableProfile;
  items: EditableBucketItem[];
  initialSelectedIds: number[];
};

function getAvatarPathFromUrl(avatarUrl: string) {
  const marker = "/storage/v1/object/public/avatars/";
  const markerPosition = avatarUrl.indexOf(marker);

  if (markerPosition === -1) {
    return null;
  }

  const encodedPath = avatarUrl.slice(
    markerPosition + marker.length,
  );

  try {
    return decodeURIComponent(encodedPath);
  } catch {
    return encodedPath;
  }
}

export function EditProfileForm({
  profile,
  items,
  initialSelectedIds,
}: EditProfileFormProps) {
  const router = useRouter();

  const [username, setUsername] = useState(profile.username);
  const [city, setCity] = useState(profile.city);
  const [bio, setBio] = useState(profile.bio);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState(
    profile.avatarUrl,
  );
  const [selectedItems, setSelectedItems] = useState<number[]>(
    initialSelectedIds,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const groupedItems = useMemo(() => {
    return items.reduce<Record<string, EditableBucketItem[]>>(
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
    event: ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0] ?? null;

    setError(null);
    setAvatar(file);

    if (file) {
      setAvatarPreview(URL.createObjectURL(file));
    } else {
      setAvatarPreview(profile.avatarUrl);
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

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setError(null);

    if (selectedItems.length < 3) {
      setError("Please select at least three bucket-list items.");
      return;
    }

    if (avatar) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!allowedTypes.includes(avatar.type)) {
        setError(
          "Your profile picture must be a JPG, PNG, or WebP file.",
        );
        return;
      }

      if (avatar.size > 5 * 1024 * 1024) {
        setError(
          "Your profile picture must be smaller than 5 MB.",
        );
        return;
      }
    }

    setIsSaving(true);

    const supabase = createClient();

    let newAvatarPath: string | null = null;
    let newAvatarUrl = profile.avatarUrl;

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please log in again.");
      }

      if (avatar) {
        const extension =
          avatar.name.split(".").pop()?.toLowerCase() ?? "jpg";

        newAvatarPath = `${user.id}/${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(newAvatarPath, avatar, {
            cacheControl: "3600",
            contentType: avatar.type,
            upsert: false,
          });

        if (uploadError) {
          throw uploadError;
        }

        const { data: publicUrlData } = supabase.storage
          .from("avatars")
          .getPublicUrl(newAvatarPath);

        newAvatarUrl = publicUrlData.publicUrl;
      }

      const { error: updateError } = await supabase.rpc(
        "update_profile_and_bucket_list",
        {
          p_username: username.trim(),
          p_city: city.trim(),
          p_bio: bio.trim(),
          p_avatar_url: newAvatarUrl,
          p_bucket_item_ids: selectedItems,
        },
      );

      if (updateError) {
        if (newAvatarPath) {
          await supabase.storage
            .from("avatars")
            .remove([newAvatarPath]);

          newAvatarPath = null;
        }

        if (updateError.code === "23505") {
          throw new Error(
            "That username is already taken. Please choose another one.",
          );
        }

        throw updateError;
      }

      if (avatar && newAvatarPath) {
        const previousAvatarPath = getAvatarPathFromUrl(
          profile.avatarUrl,
        );

        if (
          previousAvatarPath &&
          previousAvatarPath !== newAvatarPath
        ) {
          await supabase.storage
            .from("avatars")
            .remove([previousAvatarPath]);
        }
      }

      router.push("/protected");
      router.refresh();
    } catch (caughtError: unknown) {
      if (newAvatarPath) {
        await supabase.storage
          .from("avatars")
          .remove([newAvatarPath]);
      }

      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong while updating your profile.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="mx-auto max-w-4xl">
      <header className="mb-9">
        <p className="font-bold uppercase tracking-[0.2em] text-[#a855f7]">
          Edit profile
        </p>

        <h1 className="mt-2 text-4xl font-black">
          Update your information
        </h1>

        <p className="mt-3 text-white/50">
          Change how your profile appears to other Bucket
          Listers.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-8">
        <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 sm:p-8">
          <h2 className="text-2xl font-black">
            Profile information
          </h2>

          <div className="mt-7 grid gap-7 md:grid-cols-[180px_1fr]">
            <div>
              <div
                className="aspect-square w-full rounded-3xl border border-white/15 bg-white/5 bg-cover bg-center"
                style={{
                  backgroundImage: avatarPreview
                    ? `url("${avatarPreview}")`
                    : undefined,
                }}
              />

              <label className="mt-4 block cursor-pointer rounded-full border border-[#a855f7]/60 bg-[#a855f7]/15 px-4 py-3 text-center text-sm font-bold text-purple-100 transition hover:bg-[#a855f7]/25">
                Change picture

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleAvatarChange}
                  className="hidden"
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
                  className="w-full rounded-2xl border border-white/10 bg-black/40 px-4 py-3 outline-none transition focus:border-[#3b82f6]"
                  required
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-4">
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
                  className="w-full resize-none rounded-2xl border border-white/10 bg-black/40 px-4 py-3 outline-none transition focus:border-[#facc15]"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-black">
                Your bucket list
              </h2>

              <p className="mt-2 text-white/50">
                Keep at least three goals selected.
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

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => router.push("/protected")}
            disabled={isSaving}
            className="rounded-full border border-white/15 bg-white/5 px-7 py-4 font-black text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#2563eb] px-7 py-4 font-black transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSaving ? "Saving changes..." : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  );
}
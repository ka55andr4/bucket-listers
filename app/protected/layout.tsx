import { LogoutButton } from "@/components/logout-button";
import Link from "next/link";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-[#050505] text-white">
      <nav className="border-b border-white/10">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3">
          <Link
            href="/protected"
            className="text-lg font-black tracking-tight sm:text-xl"
          >
            BUCKET
            <span className="bg-gradient-to-r from-[#a855f7] via-[#3b82f6] to-[#facc15] bg-clip-text text-transparent">
              {" "}
              LISTERS
            </span>
          </Link>

          <div className="flex flex-wrap items-center justify-end gap-1 sm:gap-2">
            <Link
              href="/protected/explore"
              className="rounded-full px-3 py-2 text-sm font-bold text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              Explore
            </Link>

            <Link
              href="/protected/matches"
              className="rounded-full px-3 py-2 text-sm font-bold text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              Matches
            </Link>

            <Link
              href="/protected"
              className="rounded-full px-3 py-2 text-sm font-bold text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              Profile
            </Link>

            <LogoutButton />
          </div>
        </div>
      </nav>

      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        {children}
      </div>
    </main>
  );
}
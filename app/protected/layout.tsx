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
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link
            href="/protected"
            className="text-xl font-black tracking-tight"
          >
            BUCKET
            <span className="bg-gradient-to-r from-[#a855f7] via-[#3b82f6] to-[#facc15] bg-clip-text text-transparent">
              {" "}
              LISTERS
            </span>
          </Link>

          <LogoutButton />
        </div>
      </nav>

      <div className="mx-auto w-full max-w-6xl px-5 py-10">
        {children}
      </div>
    </main>
  );
}
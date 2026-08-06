import Link from "next/link";

const previewProfiles = [
  {
    name: "Maya",
    city: "Chicago, IL",
    commonGoals: ["See the Northern Lights", "Take a pottery class"],
    otherGoals: ["Visit Japan", "Learn to surf"],
    accent: "from-[#8b5cf6] to-[#3b82f6]",
  },
  {
    name: "Jordan",
    city: "Evanston, IL",
    commonGoals: ["Run a 5K", "Go stargazing"],
    otherGoals: ["Write a book", "Try skydiving"],
    accent: "from-[#3b82f6] to-[#facc15]",
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#050505] text-white">
      {/* Background glow */}
      <div className="pointer-events-none absolute -left-32 top-20 h-80 w-80 rounded-full bg-[#7c3aed]/25 blur-[110px]" />
      <div className="pointer-events-none absolute -right-32 top-72 h-96 w-96 rounded-full bg-[#2563eb]/20 blur-[120px]" />

      {/* Navigation */}
      <nav className="relative z-10 border-b border-white/10">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="text-xl font-black tracking-tight sm:text-2xl"
          >
            BUCKET
            <span className="bg-gradient-to-r from-[#a855f7] via-[#3b82f6] to-[#facc15] bg-clip-text text-transparent">
              {" "}
              LISTERS
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/auth/login"
              className="rounded-full px-4 py-2 text-sm font-semibold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              Log in
            </Link>

            <Link
              href="/auth/sign-up"
              className="rounded-full bg-[#facc15] px-5 py-2 text-sm font-bold text-black transition hover:scale-105 hover:bg-yellow-300"
            >
              Sign up
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 mx-auto grid max-w-7xl items-center gap-16 px-6 py-20 lg:grid-cols-2 lg:py-28">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#a855f7]/40 bg-[#a855f7]/10 px-4 py-2 text-sm font-semibold text-purple-200">
            <span className="text-[#facc15]">★</span>
            Find someone who wants to do it too
          </div>

          <h1 className="max-w-3xl text-5xl font-black leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            Your bucket list is better{" "}
            <span className="bg-gradient-to-r from-[#a855f7] via-[#3b82f6] to-[#facc15] bg-clip-text text-transparent">
              with company.
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-8 text-white/65">
            Meet people nearby who share the experiences you have always wanted
            to try. Match, chat, and start checking things off together.
          </p>

          <div className="mt-9 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/auth/sign-up"
              className="rounded-full bg-gradient-to-r from-[#8b5cf6] to-[#2563eb] px-7 py-4 text-center font-bold transition hover:scale-[1.03] hover:shadow-[0_0_35px_rgba(124,58,237,0.4)]"
            >
              Create your bucket list
            </Link>

            <a
              href="#how-it-works"
              className="rounded-full border border-white/15 bg-white/5 px-7 py-4 text-center font-bold text-white/80 transition hover:bg-white/10 hover:text-white"
            >
              See how it works
            </a>
          </div>

          <div className="mt-9 flex flex-wrap gap-x-7 gap-y-3 text-sm text-white/50">
            <span>✓ Free to join</span>
            <span>✓ Match by shared goals</span>
            <span>✓ Chat after matching</span>
          </div>
        </div>

        {/* Profile preview */}
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute inset-0 rotate-6 rounded-[2rem] bg-gradient-to-br from-[#8b5cf6]/25 to-[#2563eb]/25" />

          <div className="relative rounded-[2rem] border border-white/15 bg-[#111111]/95 p-5 shadow-2xl backdrop-blur">
            <div
              className={`flex h-72 items-end rounded-[1.5rem] bg-gradient-to-br ${previewProfiles[0].accent} p-6`}
            >
              <div>
                <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-full border-4 border-white/80 bg-black/30 text-3xl font-black">
                  M
                </div>

                <h2 className="text-3xl font-black">Maya, 24</h2>
                <p className="mt-1 text-white/75">Chicago, IL</p>
              </div>
            </div>

            <div className="px-1 pb-2 pt-6">
              <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#facc15]">
                2 bucket-list goals in common
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {previewProfiles[0].commonGoals.map((goal) => (
                  <span
                    key={goal}
                    className="rounded-full border border-[#a855f7]/50 bg-[#a855f7]/15 px-3 py-2 text-sm text-purple-100"
                  >
                    {goal}
                  </span>
                ))}
              </div>

              <p className="mt-6 text-sm font-semibold text-white/45">
                Also on Maya&apos;s list
              </p>

              <div className="mt-3 flex flex-wrap gap-2">
                {previewProfiles[0].otherGoals.map((goal) => (
                  <span
                    key={goal}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-white/65"
                  >
                    {goal}
                  </span>
                ))}
              </div>

              <div className="mt-7 flex items-center justify-center gap-6">
                <button
                  type="button"
                  aria-label="Pass"
                  className="flex h-14 w-14 items-center justify-center rounded-full border border-white/15 bg-white/5 text-2xl text-white/65"
                >
                  ×
                </button>

                <button
                  type="button"
                  aria-label="Like"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#a855f7] to-[#2563eb] text-2xl shadow-[0_0_30px_rgba(124,58,237,0.45)]"
                >
                  ♥
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section
        id="how-it-works"
        className="relative z-10 border-t border-white/10 bg-white/[0.02] px-6 py-24"
      >
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl">
            <p className="font-bold uppercase tracking-[0.2em] text-[#3b82f6]">
              How it works
            </p>

            <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-5xl">
              Dream it. Match. Do it.
            </h2>
          </div>

          <div className="mt-14 grid gap-6 md:grid-cols-3">
            <FeatureCard
              number="01"
              title="Build your list"
              description="Choose the trips, activities, skills, and experiences you want to complete."
              accent="text-[#a855f7]"
            />

            <FeatureCard
              number="02"
              title="Discover people"
              description="Explore profiles and instantly see which bucket-list goals you share."
              accent="text-[#3b82f6]"
            />

            <FeatureCard
              number="03"
              title="Match and plan"
              description="When you both like each other, start chatting and turn the goal into a real plan."
              accent="text-[#facc15]"
            />
          </div>
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/10 px-6 py-8 text-center text-sm text-white/35">
        Bucket Listers — Find someone who wants to do it too.
      </footer>
    </main>
  );
}

type FeatureCardProps = {
  number: string;
  title: string;
  description: string;
  accent: string;
};

function FeatureCard({
  number,
  title,
  description,
  accent,
}: FeatureCardProps) {
  return (
    <article className="rounded-3xl border border-white/10 bg-white/[0.04] p-7 transition hover:-translate-y-1 hover:border-white/20">
      <p className={`text-sm font-black ${accent}`}>{number}</p>
      <h3 className="mt-5 text-2xl font-black">{title}</h3>
      <p className="mt-3 leading-7 text-white/55">{description}</p>
    </article>
  );
}
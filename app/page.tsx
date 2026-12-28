import Link from "next/link"
import { MacBookMockup } from "@/components/MacBookMockup"
import { ThemeToggle } from "@/components/ThemeToggle"

const FEATURES = [
    {
        title: "Calm, focused engine",
        description:
            "A 3-line smooth-scrolling viewport with an animated caret, crisp typography, and subtle keypress audio keeps you in flow.",
        icon: (
            <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <rect x="2" y="6" width="20" height="12" rx="2" />
                <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
            </svg>
        ),
    },
    {
        title: "Instant speed analytics",
        description:
            "Track live WPM, raw speed, accuracy, and character breakdowns with smooth interactive speed curves after every run.",
        icon: (
            <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M3 3v18h18" />
                <path d="m7 14 4-4 3 3 5-6" />
            </svg>
        ),
    },
    {
        title: "Private multiplayer races",
        description:
            "Spin up a password-protected room in seconds and race friends with synchronized countdowns and live leaderboards.",
        icon: (
            <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
            >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
        ),
    },
]

export default function HomePage() {
    return (
        <div className="relative min-h-screen flex flex-col hero-ambient overflow-x-clip">
            {/* Subtle full-page grid background pattern */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 hero-grid hero-grid-mask"
            />

            {/* Clean Landing Navigation */}
            <header className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-6 pb-4 flex items-center justify-between gap-4">
                <Link
                    href="/"
                    className="flex items-center gap-2.5 group focus:outline-none"
                >
                    <div className="w-8 h-8 rounded-lg bg-accentDim border border-accent/20 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-white dark:group-hover:text-[#111214] transition-colors shadow-sm">
                        <svg
                            className="w-4 h-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M4 17l6-6-6-6M12 19h8" />
                        </svg>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <span className="font-mono font-semibold text-lg tracking-tight text-textMain">
                            typewriter
                        </span>
                        <span className="hidden sm:inline-block text-[10px] font-mono uppercase tracking-widest text-textSub px-1.5 py-0.5 rounded-md bg-surface border border-borderSoft shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                            v1.0
                        </span>
                    </div>
                </Link>

                <nav className="flex items-center gap-2 sm:gap-4">
                    <a
                        href="#features"
                        className="hidden sm:inline-block text-sm font-medium text-textSub hover:text-textMain transition-colors"
                    >
                        Features
                    </a>
                    <Link
                        href="/multiplayer"
                        className="hidden sm:inline-block text-sm font-medium text-textSub hover:text-textMain transition-colors"
                    >
                        Multiplayer
                    </Link>
                    <ThemeToggle />
                    <Link
                        href="/play"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent hover:bg-accentHover text-white dark:text-[#111214] text-sm font-semibold shadow-[0_4px_14px_rgba(79,70,229,0.25)] dark:shadow-[0_4px_14px_rgba(245,185,66,0.22)] transition-all"
                    >
                        <span>Start Typing</span>
                        <svg
                            className="w-4 h-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M5 12h14" />
                            <path d="m12 5 7 7-7 7" />
                        </svg>
                    </Link>
                </nav>
            </header>

            <main className="flex-1">
                {/* Hero Section */}
                <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 pt-10 sm:pt-16 pb-16 sm:pb-24">
                    <div className="max-w-3xl mx-auto text-center animate-fade-up">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-surface border border-borderSoft shadow-[0_2px_8px_rgba(15,23,42,0.04)] text-xs font-medium text-textSub mb-6">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            <span>
                                Real-time typing engine &bull; Solo &amp;
                                Multiplayer
                            </span>
                        </div>

                        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-textMain leading-[1.08]">
                            Find your flow.{" "}
                            <span className="bg-gradient-to-r from-indigo-600 via-indigo-500 to-sky-500 dark:from-amber-300 dark:via-amber-400 dark:to-orange-400 bg-clip-text text-transparent">
                                Type faster, cleaner, effortlessly.
                            </span>
                        </h1>

                        <p className="mt-5 text-base sm:text-lg text-textSub max-w-2xl mx-auto leading-relaxed">
                            A serene, distraction-free typing studio built for
                            speed and precision. Practice with timed sprints or
                            curated quotes, track every keystroke, and race
                            friends in private rooms.
                        </p>

                        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                            <Link
                                href="/play"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-accent hover:bg-accentHover text-white dark:text-[#111214] font-semibold text-sm shadow-[0_8px_24px_rgba(79,70,229,0.28)] dark:shadow-[0_8px_24px_rgba(245,185,66,0.22)] transition-all"
                            >
                                <span>Start Typing</span>
                                <svg
                                    className="w-4 h-4"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2.2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M5 12h14" />
                                    <path d="m12 5 7 7-7 7" />
                                </svg>
                            </Link>
                            <Link
                                href="/multiplayer"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-surface hover:bg-surfaceHover text-textMain border border-borderSoft font-semibold text-sm shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all"
                            >
                                <svg
                                    className="w-4 h-4 text-accent"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                    <circle cx="9" cy="7" r="4" />
                                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                </svg>
                                <span>Play with Friends</span>
                            </Link>
                        </div>

                        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-textMuted font-mono">
                            <span>No account required</span>
                            <span className="hidden sm:inline">&bull;</span>
                            <span>15s / 30s / 60s &amp; Quotes</span>
                            <span className="hidden sm:inline">&bull;</span>
                            <span>Optional keypress sound</span>
                        </div>
                    </div>

                    {/* MacBook Screen Showcase */}
                    <div className="mt-12 sm:mt-16">
                        <MacBookMockup
                            src="/typewriter-preview.png"
                            alt="Typewriter application interface preview inside a MacBook display"
                        />
                    </div>
                </section>

                {/* Features Section */}
                <section
                    id="features"
                    className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-12 sm:py-16"
                >
                    <div className="text-center max-w-xl mx-auto mb-10 sm:mb-12">
                        <p className="text-xs font-mono uppercase tracking-widest text-accent font-semibold mb-2">
                            Built for clarity
                        </p>
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-textMain">
                            Everything you need, nothing in the way
                        </h2>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
                        {FEATURES.map((feature) => (
                            <div
                                key={feature.title}
                                className="rounded-2xl bg-surface border border-borderSoft p-6 shadow-[0_4px_20px_rgba(15,23,42,0.035)] hover:shadow-[0_10px_30px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all"
                            >
                                <div className="w-10 h-10 rounded-xl bg-accentDim border border-accent/15 flex items-center justify-center text-accent mb-4">
                                    {feature.icon}
                                </div>
                                <h3 className="text-base font-semibold text-textMain mb-2">
                                    {feature.title}
                                </h3>
                                <p className="text-sm text-textSub leading-relaxed">
                                    {feature.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Bottom CTA Card */}
                <section className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-16">
                    <div className="rounded-3xl bg-surface border border-borderSoft px-6 py-12 sm:px-12 sm:py-14 text-center shadow-[0_10px_40px_rgba(15,23,42,0.045)]">
                        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-textMain">
                            Ready to beat your personal best?
                        </h2>
                        <p className="mt-3 text-sm sm:text-base text-textSub max-w-lg mx-auto">
                            Jump straight into a solo sprint or invite friends
                            for a quick round. Your first keystroke starts the
                            clock.
                        </p>
                        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
                            <Link
                                href="/play"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-accent hover:bg-accentHover text-white dark:text-[#111214] font-semibold text-sm shadow-[0_6px_18px_rgba(79,70,229,0.25)] dark:shadow-[0_6px_18px_rgba(245,185,66,0.2)] transition-all"
                            >
                                <span>Launch Typewriter</span>
                            </Link>
                            <Link
                                href="/multiplayer"
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-bg hover:bg-surfaceHover text-textMain border border-borderSoft font-semibold text-sm transition-all"
                            >
                                <span>Create a Room</span>
                            </Link>
                        </div>
                    </div>
                </section>
            </main>

            <footer className="w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 border-t border-borderSoft/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-textMuted">
                <div className="flex items-center gap-4">
                    <Link
                        href="/"
                        className="font-mono font-semibold text-textSub hover:text-textMain transition-colors"
                    >
                        typewriter
                    </Link>
                    <Link
                        href="/play"
                        className="hover:text-textMain transition-colors"
                    >
                        Play
                    </Link>
                    <Link
                        href="/multiplayer"
                        className="hover:text-textMain transition-colors"
                    >
                        Multiplayer
                    </Link>
                </div>
                <div className="font-mono text-[11px]">
                    5 chars = 1 word &bull; real-time engine
                </div>
            </footer>
        </div>
    )
}

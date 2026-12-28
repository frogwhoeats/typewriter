import Image from "next/image"

interface MacBookMockupProps {
    src: string
    alt: string
}

export function MacBookMockup({ src, alt }: MacBookMockupProps) {
    return (
        <div className="relative mx-auto w-full max-w-4xl select-none">
            {/* Soft ambient glow beneath the laptop */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -top-8 bottom-4 rounded-full bg-gradient-to-b from-indigo-200/40 via-sky-100/30 to-transparent blur-3xl"
            />

            <div className="relative">
                {/* Lid / Outer Aluminum Bezel */}
                <div className="mx-auto w-[92%] sm:w-[88%] rounded-t-[1.25rem] sm:rounded-t-[1.75rem] bg-gradient-to-b from-[#d8dce3] via-[#c7ccd5] to-[#aeb5c0] p-[2px] shadow-[0_24px_60px_-20px_rgba(15,23,42,0.22)]">
                    {/* Inner Dark Glass Frame */}
                    <div className="relative rounded-t-[1.15rem] sm:rounded-t-[1.6rem] bg-[#141518] px-2 pt-2 pb-1.5 sm:px-3 sm:pt-3 sm:pb-2.5 ring-1 ring-white/10">
                        {/* Top MacBook Notch & Camera */}
                        <div className="absolute left-1/2 top-0 z-20 flex h-3.5 w-16 sm:h-5 sm:w-24 -translate-x-1/2 items-center justify-center rounded-b-lg sm:rounded-b-xl bg-[#141518]">
                            <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-[#262930] ring-1 ring-white/10 flex items-center justify-center">
                                <span className="h-0.5 w-0.5 rounded-full bg-indigo-400/70" />
                            </span>
                        </div>

                        {/* Screen Display Area */}
                        <div className="relative overflow-hidden rounded-t-[0.6rem] sm:rounded-t-[0.8rem] rounded-b-[0.2rem] bg-[#111214] aspect-[1326/917]">
                            <Image
                                src={src}
                                alt={alt}
                                width={1326}
                                height={917}
                                priority
                                className="h-full w-full object-cover object-top"
                            />
                            {/* Subtle glass sheen overlay */}
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.025] to-white/[0.07]"
                            />
                        </div>
                    </div>
                </div>

                {/* Aluminum Hinge & Lower Deck */}
                <div className="relative mx-auto w-full">
                    {/* Top deck edge */}
                    <div className="relative h-3 sm:h-4 w-full rounded-t-[2px] rounded-b-[14px] sm:rounded-b-[18px] bg-gradient-to-b from-[#e9ecf1] via-[#d7dbe3] to-[#b8bec9] shadow-[0_1px_0_rgba(255,255,255,0.8)_inset,0_18px_36px_-12px_rgba(15,23,42,0.28)] border-t border-white/80">
                        {/* Centered thumb indent notch */}
                        <div className="mx-auto h-1.5 sm:h-2 w-20 sm:w-28 rounded-b-lg bg-gradient-to-b from-[#adb4c0] to-[#c7cdd6] shadow-inner" />
                    </div>

                    {/* Ground contact shadow */}
                    <div
                        aria-hidden="true"
                        className="mx-auto -mt-0.5 h-3 w-[88%] rounded-full bg-slate-900/12 blur-md"
                    />
                </div>
            </div>
        </div>
    )
}

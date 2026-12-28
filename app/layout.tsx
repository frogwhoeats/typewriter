import type { Metadata } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import { ThemeProvider } from "@/components/ThemeProvider"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const jetbrainsMono = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-jetbrains-mono",
})

export const metadata: Metadata = {
    title: "Typewriter | move faster than that amigo",
    description:
        "A sleek, minimalist real-time typing speed test built with Next.js.",
}

const themeInitScript = `
(() => {
    try {
        const stored = window.localStorage.getItem("typewriter-theme");
        if (stored === "dark") {
            document.documentElement.classList.add("dark");
        } else {
            document.documentElement.classList.remove("dark");
        }
    } catch {}
})();
`

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html
            lang="en"
            suppressHydrationWarning
            className={`${inter.variable} ${jetbrainsMono.variable}`}
        >
            <head>
                <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
            </head>
            <body className="min-h-screen flex flex-col justify-between bg-bg text-textMain antialiased selection:bg-accent/20 selection:text-accent">
                <ThemeProvider>{children}</ThemeProvider>
            </body>
        </html>
    )
}

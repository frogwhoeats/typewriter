import type { Metadata } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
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

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html
            lang="en"
            className={`dark ${inter.variable} ${jetbrainsMono.variable}`}
        >
            <body className="min-h-screen flex flex-col justify-between selection:bg-accent/30 selection:text-textMain">
                {children}
            </body>
        </html>
    )
}

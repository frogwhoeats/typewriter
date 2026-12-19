import "./global.css"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Typewriter",
  description:
    "A minimalist typing speed test inspired by classic mechanical typewriters.",
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}

"use client"

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from "react"

export type Theme = "light" | "dark"

interface ThemeContextValue {
    theme: Theme
    toggleTheme: () => void
    setTheme: (theme: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue>({
    theme: "light",
    toggleTheme: () => {},
    setTheme: () => {},
})

const STORAGE_KEY = "typewriter-theme"

export function ThemeProvider({ children }: { children: ReactNode }) {
    const [theme, setThemeState] = useState<Theme>("light")

    useEffect(() => {
        const isDark = document.documentElement.classList.contains("dark")
        setThemeState(isDark ? "dark" : "light")
    }, [])

    const applyTheme = useCallback((next: Theme) => {
        setThemeState(next)
        document.documentElement.classList.toggle("dark", next === "dark")
        try {
            window.localStorage.setItem(STORAGE_KEY, next)
        } catch {
            // Ignore storage errors in private browsing contexts
        }
    }, [])

    const toggleTheme = useCallback(() => {
        setThemeState((prev) => {
            const next: Theme = prev === "dark" ? "light" : "dark"
            document.documentElement.classList.toggle("dark", next === "dark")
            try {
                window.localStorage.setItem(STORAGE_KEY, next)
            } catch {
                // Ignore storage errors in private browsing contexts
            }
            return next
        })
    }, [])

    return (
        <ThemeContext.Provider
            value={{ theme, toggleTheme, setTheme: applyTheme }}
        >
            {children}
        </ThemeContext.Provider>
    )
}

export function useTheme() {
    return useContext(ThemeContext)
}

"use client"

import { useEffect, useRef } from "react"
import Chart from "chart.js/auto"
import { WpmSample } from "@/types/typing"
import { useTheme } from "@/components/ThemeProvider"

interface WpmChartProps {
    samples: WpmSample[]
}

export function WpmChart({ samples }: WpmChartProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const chartRef = useRef<Chart | null>(null)
    const { theme } = useTheme()

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        if (chartRef.current) {
            chartRef.current.destroy()
        }

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        const isDark = theme === "dark"
        const accentColor = isDark ? "#f5b942" : "#4f46e5"
        const gradientTop = isDark
            ? "rgba(245, 185, 66, 0.25)"
            : "rgba(79, 70, 229, 0.2)"
        const gradientBottom = isDark
            ? "rgba(245, 185, 66, 0.0)"
            : "rgba(79, 70, 229, 0.0)"
        const rawColor = isDark ? "#636a76" : "#9aa1ad"
        const legendColor = isDark ? "#929aa7" : "#5f6672"
        const tooltipBg = isDark ? "#111214" : "#ffffff"
        const tooltipTitle = isDark ? "#e2e4e9" : "#18181b"
        const tooltipBorder = isDark ? "rgba(255,255,255,0.08)" : "#e4e7ec"
        const gridX = isDark ? "rgba(255,255,255,0.03)" : "rgba(15,23,42,0.04)"
        const gridY = isDark ? "rgba(255,255,255,0.05)" : "rgba(15,23,42,0.06)"
        const tickColor = isDark ? "#636a76" : "#9aa1ad"

        const gradient = ctx.createLinearGradient(0, 0, 0, 240)
        gradient.addColorStop(0, gradientTop)
        gradient.addColorStop(1, gradientBottom)

        chartRef.current = new Chart(ctx, {
            type: "line",
            data: {
                labels: samples.map((s) => `${s.sec}s`),
                datasets: [
                    {
                        label: "WPM",
                        data: samples.map((s) => s.wpm),
                        borderColor: accentColor,
                        backgroundColor: gradient,
                        borderWidth: 2.5,
                        tension: 0.35,
                        fill: true,
                        pointRadius: 2.5,
                        pointHoverRadius: 5,
                        pointBackgroundColor: accentColor,
                    },
                    {
                        label: "Raw",
                        data: samples.map((s) => s.raw),
                        borderColor: rawColor,
                        borderDash: [4, 4],
                        borderWidth: 1.5,
                        tension: 0.35,
                        fill: false,
                        pointRadius: 0,
                        pointHoverRadius: 4,
                    },
                ],
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: "index", intersect: false },
                plugins: {
                    legend: {
                        display: true,
                        align: "end",
                        labels: {
                            color: legendColor,
                            boxWidth: 10,
                            boxHeight: 10,
                            usePointStyle: true,
                            font: { family: "JetBrains Mono", size: 11 },
                        },
                    },
                    tooltip: {
                        backgroundColor: tooltipBg,
                        titleColor: tooltipTitle,
                        bodyColor: accentColor,
                        borderColor: tooltipBorder,
                        borderWidth: 1,
                        padding: 10,
                        titleFont: { family: "JetBrains Mono", size: 11 },
                        bodyFont: { family: "JetBrains Mono", size: 12 },
                    },
                },
                scales: {
                    x: {
                        grid: { color: gridX },
                        ticks: {
                            color: tickColor,
                            maxTicksLimit: 10,
                            font: { family: "JetBrains Mono", size: 10 },
                        },
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: gridY },
                        ticks: {
                            color: tickColor,
                            font: { family: "JetBrains Mono", size: 10 },
                        },
                    },
                },
            },
        })

        return () => {
            chartRef.current?.destroy()
        }
    }, [samples, theme])

    return (
        <div className="lg:col-span-9 w-full h-56 sm:h-64 relative">
            <canvas ref={canvasRef} />
        </div>
    )
}

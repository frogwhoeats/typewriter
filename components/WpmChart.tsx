"use client"

import { useEffect, useRef } from "react"
import Chart from "chart.js/auto"
import { WpmSample } from "@/types/typing"

interface WpmChartProps {
    samples: WpmSample[]
}

export function WpmChart({ samples }: WpmChartProps) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null)
    const chartRef = useRef<Chart | null>(null)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        if (chartRef.current) {
            chartRef.current.destroy()
        }

        const ctx = canvas.getContext("2d")
        if (!ctx) return

        const gradient = ctx.createLinearGradient(0, 0, 0, 240)
        gradient.addColorStop(0, "rgba(245, 185, 66, 0.25)")
        gradient.addColorStop(1, "rgba(245, 185, 66, 0.0)")

        chartRef.current = new Chart(ctx, {
            type: "line",
            data: {
                labels: samples.map((s) => `${s.sec}s`),
                datasets: [
                    {
                        label: "WPM",
                        data: samples.map((s) => s.wpm),
                        borderColor: "#f5b942",
                        backgroundColor: gradient,
                        borderWidth: 2.5,
                        tension: 0.35,
                        fill: true,
                        pointRadius: 2.5,
                        pointHoverRadius: 5,
                        pointBackgroundColor: "#f5b942",
                    },
                    {
                        label: "Raw",
                        data: samples.map((s) => s.raw),
                        borderColor: "#565c67",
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
                            color: "#848c99",
                            boxWidth: 10,
                            boxHeight: 10,
                            usePointStyle: true,
                            font: { family: "JetBrains Mono", size: 11 },
                        },
                    },
                    tooltip: {
                        backgroundColor: "#111214",
                        titleColor: "#e2e4e9",
                        bodyColor: "#f5b942",
                        borderColor: "rgba(255,255,255,0.08)",
                        borderWidth: 1,
                        padding: 10,
                        titleFont: { family: "JetBrains Mono", size: 11 },
                        bodyFont: { family: "JetBrains Mono", size: 12 },
                    },
                },
                scales: {
                    x: {
                        grid: { color: "rgba(255,255,255,0.03)" },
                        ticks: {
                            color: "#565c67",
                            maxTicksLimit: 10,
                            font: { family: "JetBrains Mono", size: 10 },
                        },
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: "rgba(255,255,255,0.05)" },
                        ticks: {
                            color: "#565c67",
                            font: { family: "JetBrains Mono", size: 10 },
                        },
                    },
                },
            },
        })

        return () => {
            chartRef.current?.destroy()
        }
    }, [samples])

    return (
        <div className="lg:col-span-9 w-full h-56 sm:h-64 relative">
            <canvas ref={canvasRef} />
        </div>
    )
}

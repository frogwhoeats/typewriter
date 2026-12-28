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
        gradient.addColorStop(0, "rgba(79, 70, 229, 0.2)")
        gradient.addColorStop(1, "rgba(79, 70, 229, 0.0)")

        chartRef.current = new Chart(ctx, {
            type: "line",
            data: {
                labels: samples.map((s) => `${s.sec}s`),
                datasets: [
                    {
                        label: "WPM",
                        data: samples.map((s) => s.wpm),
                        borderColor: "#4f46e5",
                        backgroundColor: gradient,
                        borderWidth: 2.5,
                        tension: 0.35,
                        fill: true,
                        pointRadius: 2.5,
                        pointHoverRadius: 5,
                        pointBackgroundColor: "#4f46e5",
                    },
                    {
                        label: "Raw",
                        data: samples.map((s) => s.raw),
                        borderColor: "#9aa1ad",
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
                            color: "#5f6672",
                            boxWidth: 10,
                            boxHeight: 10,
                            usePointStyle: true,
                            font: { family: "JetBrains Mono", size: 11 },
                        },
                    },
                    tooltip: {
                        backgroundColor: "#ffffff",
                        titleColor: "#18181b",
                        bodyColor: "#4f46e5",
                        borderColor: "#e4e7ec",
                        borderWidth: 1,
                        padding: 10,
                        titleFont: { family: "JetBrains Mono", size: 11 },
                        bodyFont: { family: "JetBrains Mono", size: 12 },
                    },
                },
                scales: {
                    x: {
                        grid: { color: "rgba(15,23,42,0.04)" },
                        ticks: {
                            color: "#9aa1ad",
                            maxTicksLimit: 10,
                            font: { family: "JetBrains Mono", size: 10 },
                        },
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: "rgba(15,23,42,0.06)" },
                        ticks: {
                            color: "#9aa1ad",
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

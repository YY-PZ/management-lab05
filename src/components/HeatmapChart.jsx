import { useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import { getColorForScore } from "./utils";

export default function HeatmapChart({ heatmapData }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        if (!heatmapData) return;

        const ctx = canvasRef.current.getContext("2d");

        const dataPoints = [];

        for (let prob = 5; prob >= 1; prob--) {
            for (let imp = 1; imp <= 5; imp++) {
                const cell = heatmapData[`${prob}-${imp}`];
                const scores = cell.risks.map((r) => r.score);
                const avgScore = scores.length
                    ? scores.reduce((a, b) => a + b, 0) / scores.length
                    : 0;

                dataPoints.push({
                    x: imp,
                    y: prob,
                    v: cell.risks.length,
                    avgScore,
                    risks: cell.risks,
                    r: cell.risks.length > 0 ? Math.max(20, cell.risks.length * 15) : 0,
                });
            }
        }

        // Plugin to draw numbers on each bubble indicating the number of risks in that cell
        const bubbleLabelPlugin = {
            id: "bubbleLabel",
            afterDatasetsDraw(chart) {
                const { ctx, data } = chart;
                const alpha = typeof chart.$labelAlpha === "number" ? chart.$labelAlpha : 1;
                if (alpha <= 0) return; // wait until animation says it's time to reveal labels
                data.datasets.forEach((dataset, di) => {
                    const meta = chart.getDatasetMeta(di);
                    meta.data.forEach((el, i) => {
                        const datum = dataset.data[i];
                        // Use rendered radius from element for accurate sizing
                        const radius = el?.options?.radius ?? datum?.r ?? 0;
                        if (!radius || radius < 10) return; // too small to label

                        const { x, y } = el.getProps(["x", "y"], true);
                        const value = typeof datum.v === "number" ? datum.v : (Array.isArray(datum.risks) ? datum.risks.length : 0);
                        const text = String(value);
                        if (value <= 0) return; // nothing to show

                        // Scale font with bubble radius, with sane limits
                        const fontSize = Math.max(10, Math.min(Math.round(radius * 0.6), 22));
                        ctx.save();
                        ctx.font = `${fontSize}px -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif`;
                        ctx.textAlign = "center";
                        ctx.textBaseline = "middle";

                        // Fade-in effect synced with chart animation progress
                        ctx.globalAlpha = Math.max(0, Math.min(1, alpha));

                        // Dark fill for readability (no background/outline)
                        ctx.fillStyle = "#1f2937"; // slate-800
                        ctx.fillText(text, x, y);
                        ctx.restore();
                    });
                });
            },
        };

        const chart = new Chart(ctx, {
            type: "bubble",
            data: {
                datasets: [
                    {
                        data: dataPoints,
                        backgroundColor: dataPoints.map((d) =>
                            d.v === 0 ? "rgba(220,220,220,0.3)" : getColorForScore(d.avgScore)
                        ),
                        borderColor: dataPoints.map((d) =>
                            d.v === 0
                                ? "rgba(180,180,180,0.5)"
                                : getColorForScore(d.avgScore).replace("0.8", "1")
                        ),
                        borderWidth: 2,
                    },
                ],
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                plugins: {
                    legend: { display: false },

                    tooltip: {
                        backgroundColor: "white",
                        titleColor: "#2c3e50",
                        bodyColor: "#34495e",
                        borderColor: "#ddd",
                        borderWidth: 1,
                        padding: 14,
                        displayColors: false,

                        callbacks: {
                            title: (items) => {
                                const p = items[0].raw;
                                return `Likelihood: ${p.y}  |  Impact: ${p.x}`;
                            },
                            afterTitle: (items) => {
                                const p = items[0].raw;

                                if (p.risks.length === 0) return ["No risks"];

                                return [
                                    "",
                                    `Risks: ${p.risks.length}`,
                                    "",
                                    ...p.risks.map(
                                        (r, i) =>
                                            `${i + 1}. ${r.category}: ${r.name.substring(0, 60)}${
                                                r.name.length > 60 ? "..." : ""
                                            }`
                                    ),
                                ];
                            },
                        },
                    },
                },

                // Animate bubbles first, then fade-in labels near the end
                animation: {
                    duration: 900,
                    easing: "easeOutCubic",
                    onProgress: (anim) => {
                        const p = anim.currentStep / anim.numSteps;
                        // start revealing labels after 60% of the animation
                        const alpha = (p - 0.6) / 0.4; // maps [0.6..1] -> [0..1]
                        anim.chart.$labelAlpha = Math.max(0, Math.min(1, alpha));
                    },
                    onComplete: (anim) => {
                        anim.chart.$labelAlpha = 1;
                    },
                },

                scales: {
                    x: {
                        min: 0.5,
                        max: 5.5,
                        ticks: { stepSize: 1 },
                        title: { text: "Impact", display: true },
                    },

                    y: {
                        min: 0.5,
                        max: 5.5,
                        ticks: { stepSize: 1 },
                        title: { text: "Likelihood", display: true },
                    },
                },
            },
            plugins: [bubbleLabelPlugin],
        });

        return () => chart.destroy();
    }, [heatmapData]);

    return (
        <div style={{ position: "relative", width: "100%", height: "600px" }}>
            <canvas ref={canvasRef}></canvas>
        </div>
    );
}

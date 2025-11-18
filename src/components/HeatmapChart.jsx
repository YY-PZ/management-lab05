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
        });

        return () => chart.destroy();
    }, [heatmapData]);

    return (
        <div style={{ position: "relative", width: "100%", height: "600px" }}>
            <canvas ref={canvasRef}></canvas>
        </div>
    );
}

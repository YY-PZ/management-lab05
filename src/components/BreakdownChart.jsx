import { useMemo, useRef, useState } from "react";
import { getRiskLevel } from "./utils";

export default function BreakdownChart({ risks = [] }) {
    const containerRef = useRef(null);
    const [tip, setTip] = useState({ visible: false, x: 0, y: 0, title: "", lines: [] });

    const { categories, totals } = useMemo(() => {
        const map = new Map();
        let totalHigh = 0,
            totalMedium = 0,
            totalLow = 0,
            totalRisks = 0;

        for (const r of risks) {
            if (!r) continue;
            const cat = r.category || "Other";
            const level = getRiskLevel(r.score || 0); // returns 'high' | 'medium' | 'low'

            if (!map.has(cat)) map.set(cat, { low: 0, medium: 0, high: 0, lowList: [], mediumList: [], highList: [] });
            const entry = map.get(cat);
            entry[level] += 1;
            if (level === "low") entry.lowList.push(r);
            else if (level === "medium") entry.mediumList.push(r);
            else entry.highList.push(r);

            if (level === "high") totalHigh++;
            else if (level === "medium") totalMedium++;
            else totalLow++;

            totalRisks++;
        }

        const categories = Array.from(map.entries())
            .map(([name, counts]) => ({
                name,
                ...counts,
                total: counts.low + counts.medium + counts.high,
            }))
            .sort((a, b) => b.total - a.total);

        const maxTotal = categories.reduce((m, c) => Math.max(m, c.total), 0) || 1;

        return {
            categories: categories.map((c) => ({ ...c, maxTotal })),
            totals: { totalHigh, totalMedium, totalLow, totalRisks },
        };
    }, [risks]);

    const showTip = (evt, categoryName, level, list) => {
        const rect = containerRef.current?.getBoundingClientRect();
        const x = rect ? evt.clientX - rect.left + 12 : evt.clientX + 12;
        const y = rect ? evt.clientY - rect.top + 12 : evt.clientY + 12;

        const prettyLevel = level.charAt(0).toUpperCase() + level.slice(1);
        const maxLines = 8;
        const lines = [];
        if (!list || list.length === 0) {
            lines.push("No risks");
        } else {
            lines.push(`Risks: ${list.length}`, "");
            const items = list.slice(0, maxLines);
            for (let i = 0; i < items.length; i++) {
                const r = items[i];
                const name = (r?.name || "Unnamed risk").toString();
                const short = name.length > 80 ? name.substring(0, 80) + "..." : name;
                lines.push(`${i + 1}. ${r.category}: ${short}`);
            }
            if (list.length > maxLines) {
                lines.push(`… and ${list.length - maxLines} more`);
            }
        }

        setTip({
            visible: true,
            x,
            y,
            title: `${categoryName} — ${prettyLevel}`,
            lines,
        });
    };

    const hideTip = () => setTip((t) => ({ ...t, visible: false }));

    if (!risks || risks.length === 0) {
        return <p>Loading breakdown...</p>;
    }

    return (
        <div className="breakdown-container" ref={containerRef} style={{ position: "relative" }}>
            <div className="chart-wrapper" style={{ height: "auto" }}>
                <div className="breakdown-list">
                    {categories.map((c) => {
                        const pctWidth = (n) => `${(n / c.maxTotal) * 100}%`;
                        return (
                            <div key={c.name} className="breakdown-row">
                                <div className="breakdown-label" title={c.name}>
                                    {c.name}
                                </div>
                                <div className="breakdown-bar" aria-label={`${c.name} stacked risk counts`}>
                                    {c.low > 0 && (
                                        <div
                                            className="bar-seg low"
                                            style={{ width: pctWidth(c.low) }}
                                            title={`Low: ${c.low}`}
                                            onMouseEnter={(e) => showTip(e, c.name, "low", c.lowList)}
                                            onMouseMove={(e) => showTip(e, c.name, "low", c.lowList)}
                                            onMouseLeave={hideTip}
                                        >
                                            <span className="bar-count">{c.low}</span>
                                        </div>
                                    )}
                                    {c.medium > 0 && (
                                        <div
                                            className="bar-seg medium"
                                            style={{ width: pctWidth(c.medium) }}
                                            title={`Medium: ${c.medium}`}
                                            onMouseEnter={(e) => showTip(e, c.name, "medium", c.mediumList)}
                                            onMouseMove={(e) => showTip(e, c.name, "medium", c.mediumList)}
                                            onMouseLeave={hideTip}
                                        >
                                            <span className="bar-count">{c.medium}</span>
                                        </div>
                                    )}
                                    {c.high > 0 && (
                                        <div
                                            className="bar-seg high"
                                            style={{ width: pctWidth(c.high) }}
                                            title={`High: ${c.high}`}
                                            onMouseEnter={(e) => showTip(e, c.name, "high", c.highList)}
                                            onMouseMove={(e) => showTip(e, c.name, "high", c.highList)}
                                            onMouseLeave={hideTip}
                                        >
                                            <span className="bar-count">{c.high}</span>
                                        </div>
                                    )}
                                </div>
                                <div className="breakdown-total" aria-label={`Total for ${c.name}`}>
                                    {c.total}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            <div className="stats">
                <div className="stat-card high">
                    <div className="stat-label">High Risk</div>
                    <div className="stat-value" id="highCount">{totals.totalHigh}</div>
                </div>
                <div className="stat-card medium">
                    <div className="stat-label">Medium Risk</div>
                    <div className="stat-value" id="mediumCount">{totals.totalMedium}</div>
                </div>
                <div className="stat-card low">
                    <div className="stat-label">Low Risk</div>
                    <div className="stat-value" id="lowCount">{totals.totalLow}</div>
                </div>
                <div className="stat-card neutral">
                    <div className="stat-label">Total Risks</div>
                    <div className="stat-value" id="totalCount">{totals.totalRisks}</div>
                </div>
            </div>

            {tip.visible && (
                <div
                    className="rb-tooltip"
                    style={{ position: "absolute", left: tip.x, top: tip.y }}
                    role="tooltip"
                >
                    <div className="rb-tooltip-title">{tip.title}</div>
                    {tip.lines.map((ln, idx) => (
                        <div key={idx} className="rb-tooltip-line">
                            {ln === "" ? "\u00A0" : ln}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

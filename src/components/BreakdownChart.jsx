import { useMemo, useRef, useState } from "react";
import { getRiskLevel } from "./utils";

export default function BreakdownChart({ risks = [] }) {
    const containerRef = useRef(null);
    const [tip, setTip] = useState({ visible: false, x: 0, y: 0, title: "", lines: [] });
    const [selectedStat, setSelectedStat] = useState(null); // 'high' | 'medium' | 'low' | 'all' | null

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

    // Global lists by level for the clickable stat cards
    const levelLists = useMemo(() => {
        const high = [];
        const medium = [];
        const low = [];
        for (const r of risks || []) {
            const lvl = getRiskLevel(r?.score || 0);
            if (lvl === "high") high.push(r);
            else if (lvl === "medium") medium.push(r);
            else low.push(r);
        }
        const sortDesc = (a, b) => (b.score ?? 0) - (a.score ?? 0);
        high.sort(sortDesc);
        medium.sort(sortDesc);
        low.sort(sortDesc);
        const all = [...high, ...medium, ...low];
        return { high, medium, low, all };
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
                <div
                    className="stat-card high"
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedStat === "high"}
                    onClick={() => setSelectedStat((s) => (s === "high" ? null : "high"))}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSelectedStat((s) => (s === "high" ? null : "high"));
                    }}
                    style={selectedStat === "high" ? { boxShadow: "0 0 0 3px rgba(231,76,60,0.25)" } : undefined}
                >
                    <div className="stat-label">High Risk</div>
                    <div className="stat-value" id="highCount">{totals.totalHigh}</div>
                </div>
                <div
                    className="stat-card medium"
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedStat === "medium"}
                    onClick={() => setSelectedStat((s) => (s === "medium" ? null : "medium"))}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSelectedStat((s) => (s === "medium" ? null : "medium"));
                    }}
                    style={selectedStat === "medium" ? { boxShadow: "0 0 0 3px rgba(243,156,18,0.25)" } : undefined}
                >
                    <div className="stat-label">Medium Risk</div>
                    <div className="stat-value" id="mediumCount">{totals.totalMedium}</div>
                </div>
                <div
                    className="stat-card low"
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedStat === "low"}
                    onClick={() => setSelectedStat((s) => (s === "low" ? null : "low"))}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSelectedStat((s) => (s === "low" ? null : "low"));
                    }}
                    style={selectedStat === "low" ? { boxShadow: "0 0 0 3px rgba(39,174,96,0.25)" } : undefined}
                >
                    <div className="stat-label">Low Risk</div>
                    <div className="stat-value" id="lowCount">{totals.totalLow}</div>
                </div>
                <div
                    className="stat-card neutral"
                    role="button"
                    tabIndex={0}
                    aria-pressed={selectedStat === "all"}
                    onClick={() => setSelectedStat((s) => (s === "all" ? null : "all"))}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") setSelectedStat((s) => (s === "all" ? null : "all"));
                    }}
                    style={selectedStat === "all" ? { boxShadow: "0 0 0 3px rgba(149,165,166,0.35)" } : undefined}
                >
                    <div className="stat-label">Total Risks</div>
                    <div className="stat-value" id="totalCount">{totals.totalRisks}</div>
                </div>
            </div>

            {/* Click-through list revealed by stat cards */}
            {selectedStat && (
                <div style={{ marginTop: 20 }}>
                    <div style={{
                        fontWeight: 800,
                        color: "#2c3e50",
                        marginBottom: 10,
                    }}>
                        {selectedStat === "all" ? "All risks" : `${selectedStat.charAt(0).toUpperCase()}${selectedStat.slice(1)} risks`} ({levelLists[selectedStat]?.length || 0})
                    </div>
                    {levelLists[selectedStat]?.length ? (
                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {levelLists[selectedStat].map((r, idx) => {
                                const lvl = getRiskLevel(r?.score || 0);
                                const accent = lvl === "high" ? "#e74c3c" : lvl === "medium" ? "#f39c12" : "#27ae60";
                                const levelBg = lvl === "high" ? "rgba(231, 76, 60, 0.15)" : lvl === "medium" ? "rgba(243, 156, 18, 0.15)" : "rgba(39, 174, 96, 0.15)";
                                const status = (r.status || "").trim();
                                const statusBg = (() => {
                                    const s = status.toLowerCase();
                                    if (s.includes("open") || s.includes("new")) return "#fee2e2"; // red-100
                                    if (s.includes("mitigat") || s.includes("in progress") || s.includes("progress")) return "#fff7ed"; // orange-50
                                    if (s.includes("closed") || s.includes("resolved") || s.includes("done")) return "#ecfdf5"; // green-50
                                    return "#f3f4f6"; // gray-100
                                })();
                                // Sanitize owner display: remove leading @ symbols
                                const initials = (() => {
                                    const name = (r.owner || "").trim().replace(/^@+/, "");
                                    if (!name) return "?";
                                    const parts = name.split(/\s+/).filter(Boolean);
                                    const first = parts[0]?.[0] || "";
                                    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
                                    return (first + last).toUpperCase() || first.toUpperCase() || "?";
                                })();
                                const ownerDisplay = (r.owner || "").trim().replace(/^@+/, "");
                                const p = Number.isFinite(r?.probability) ? r.probability : "?";
                                const iVal = Number.isFinite(r?.impact) ? r.impact : "?";
                                const score = Number.isFinite(r?.score) ? r.score : (Number.isFinite(r?.probability) && Number.isFinite(r?.impact) ? r.probability * r.impact : "?");

                                return (
                                    <div
                                        key={r.id ?? `${r.name}-${idx}`}
                                        style={{
                                            border: "1px solid #e5e7eb",
                                            background: "#fff",
                                            borderRadius: 12,
                                            padding: 12,
                                            boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                                            borderLeft: `6px solid ${accent}`,
                                        }}
                                        title={`${r.category}: ${r.name}`}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                                            <div style={{ minWidth: 0, display: "flex", alignItems: "center", gap: 10 }}>
                                                <div style={{ display: "grid", gap: 2, minWidth: 0 }}>
                                                    <div style={{ fontWeight: 700, color: "#0f172a", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.category}</div>
                                                    <div style={{ color: "#334155", fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</div>
                                                </div>
                                            </div>
                                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                <span style={{ background: levelBg, color: "#0f172a", border: "1px solid rgba(0,0,0,0.06)", padding: "2px 8px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>{lvl.toUpperCase()}</span>
                                                <span style={{ fontWeight: 800, color: "#0f172a", minWidth: 28, textAlign: "right" }}>{score}</span>
                                            </div>
                                        </div>

                                        <div style={{ marginTop: 8, background: "#f1f5f9", borderRadius: 999, height: 8, overflow: "hidden" }} aria-hidden>
                                            <div style={{ width: `${Math.min(100, (Number(score) || 0) / 25 * 100)}%`, height: "100%", background: accent, transition: "width 400ms ease" }} />
                                        </div>

                                        {/* Simplified meta: only Status badge kept; removed Matrix Cell and P×I per requirement */}
                                        <div style={{ marginTop: 10 }}>
                                            <div style={{ display: "inline-block", background: statusBg, border: "1px solid rgba(0,0,0,0.06)", padding: "2px 8px", borderRadius: 999, fontSize: 12, fontWeight: 600, color: "#0f172a" }}>{status || "—"}</div>
                                        </div>

                                        <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 10 }}>
                                            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "#f8fafc", border: "1px solid #e2e8f0", padding: "4px 8px", borderRadius: 999 }}>
                                                <span style={{ width: 22, height: 22, borderRadius: "50%", background: "#e2e8f0", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, color: "#334155" }}>{initials}</span>
                                                <span style={{ color: "#334155", fontSize: 12 }}>{ownerDisplay || "—"}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div style={{
                            background: "#f8fafc",
                            border: "1px dashed #e5e7eb",
                            color: "#64748b",
                            padding: 12,
                            borderRadius: 8,
                        }}>
                            No risks to display.
                        </div>
                    )}
                </div>
            )}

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

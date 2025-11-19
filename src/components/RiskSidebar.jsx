import { useEffect, useMemo, useState } from "react";
import { getRiskLevel, getColorForScore } from "./utils";

export default function RiskSidebar({ risks = [], onFilterChange }) {
    // Filters: status and importance (level). Sorting is fixed High -> Low
    const [status, setStatus] = useState("all");
    const [level, setLevel] = useState("all");
    const [expandedId, setExpandedId] = useState(null);

    // collect unique statuses for dropdown
    const statuses = useMemo(() => {
        const set = new Set(risks.map((r) => (r.status || "").trim()).filter(Boolean));
        return ["all", ...Array.from(set).sort((a, b) => a.localeCompare(b))];
    }, [risks]);

    const filtered = useMemo(() => {
        let list = [...risks];
        if (status && status !== "all") {
            list = list.filter((r) => (r.status || "").trim() === status);
        }
        if (level && level !== "all") {
            list = list.filter((r) => getRiskLevel(r.score) === level);
        }
        // Fixed sort: by score descending (High -> Low)
        list.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        return list;
    }, [risks, status, level]);

    // Emit filter changes to parent (if provided) so the rest of the page can react
    // Keeps backward compatibility when not provided
    useEffect(() => {
        if (typeof onFilterChange === "function") {
            // Emit status and level to parent; keep other filters neutral
            onFilterChange({ query: "", level, owner: "all", status });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [status, level]);

    const countByLevel = useMemo(() => {
        const acc = { high: 0, medium: 0, low: 0 };
        for (const r of risks) acc[getRiskLevel(r.score)]++;
        return acc;
    }, [risks]);

    const styles = {
        container: {
            display: "flex",
            flexDirection: "column",
            gap: 12,
        },
        controls: {
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: 8,
            alignItems: "center",
            background: "#f8fafc",
            border: "1px solid #e5e7eb",
            padding: 10,
            borderRadius: 10,
        },
        input: {
            padding: "8px 10px",
            borderRadius: 8,
            border: "1px solid #d1d5db",
            outline: "none",
            fontSize: 14,
        },
        select: {
            padding: "8px 10px",
            borderRadius: 8,
            border: "1px solid #d1d5db",
            background: "white",
            color: "#111827",
            fontSize: 14,
        },
        legend: {
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            fontSize: 12,
            color: "#475569",
        },
        chip: (bg) => ({
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            background: bg,
            color: "#0f172a",
            border: "1px solid #e2e8f0",
            padding: "4px 8px",
            borderRadius: 999,
        }),
        list: { display: "flex", flexDirection: "column", gap: 8 },
        card: (c) => ({
            border: "1px solid #e5e7eb",
            background: "#fff",
            borderLeft: `6px solid ${c}`,
            borderRadius: 10,
            padding: 10,
            boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
            cursor: "pointer",
        }),
        headerRow: {
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 8,
        },
        title: { fontWeight: 600, color: "#0f172a" },
        subtitle: { color: "#475569", fontSize: 12 },
        badge: (bg) => ({
            background: bg,
            color: "#0f172a",
            border: "1px solid rgba(0,0,0,0.06)",
            padding: "2px 8px",
            borderRadius: 999,
            fontSize: 12,
            fontWeight: 600,
        }),
        progressWrap: {
            marginTop: 8,
            background: "#f1f5f9",
            borderRadius: 999,
            height: 8,
            overflow: "hidden",
        },
        progress: (w, c) => ({ width: `${w}%`, height: "100%", background: c }),
        details: {
            marginTop: 10,
            borderTop: "1px dashed #e2e8f0",
            paddingTop: 10,
            color: "#334155",
            fontSize: 13,
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
        },
        empty: {
            padding: 16,
            border: "1px dashed #e5e7eb",
            borderRadius: 10,
            textAlign: "center",
            color: "#64748b",
            background: "#f8fafc",
        },
    };

    const levelColor = (lvl) => {
        if (lvl === "high") return "rgba(231, 76, 60, 0.2)";
        if (lvl === "medium") return "rgba(243, 156, 18, 0.2)";
        return "rgba(39, 174, 96, 0.2)";
    };

    return (
        <div className="sidebar" style={styles.container}>
            <h3 style={{ margin: 0 }}>Risk Heat Ranking</h3>

            <div style={styles.controls}>
                <label style={{ fontSize: 12, color: "#475569" }} htmlFor="statusFilter">Status</label>
                <select
                    id="statusFilter"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    style={styles.select}
                    aria-label="Filter by status"
                >
                    {statuses.map((s) => (
                        <option key={s} value={s}>
                            {s === "all" ? "All statuses" : s}
                        </option>
                    ))}
                </select>

                <label style={{ fontSize: 12, color: "#475569", marginTop: 6 }} htmlFor="levelFilter">Importance</label>
                <select
                    id="levelFilter"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    style={styles.select}
                    aria-label="Filter by importance level"
                >
                    <option value="all">All levels</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>
            </div>

            <div style={styles.legend} aria-label="Legend">
                <span style={styles.chip("rgba(231, 76, 60, 0.15)")}>High: {countByLevel.high}</span>
                <span style={styles.chip("rgba(243, 156, 18, 0.15)")}>Medium: {countByLevel.medium}</span>
                <span style={styles.chip("rgba(39, 174, 96, 0.15)")}>Low: {countByLevel.low}</span>
            </div>

            <div style={styles.list}>
                {filtered.length === 0 && (
                    <div style={styles.empty}>No risks to display.</div>
                )}

                {filtered.map((r, i) => {
                    const lvl = getRiskLevel(r.score);
                    const accent = getColorForScore(r.score).replace("0.8", "0.9");
                    const isOpen = expandedId === r.id;
                    return (
                        <div
                            key={r.id}
                            role="button"
                            tabIndex={0}
                            onClick={() => setExpandedId(isOpen ? null : r.id)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") setExpandedId(isOpen ? null : r.id);
                            }}
                            className={`risk-item ${lvl}`}
                            style={styles.card(accent)}
                            aria-expanded={isOpen}
                        >
                            <div style={styles.headerRow}>
                                <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                                    <span className="risk-number" style={{ color: "#64748b", width: 22, textAlign: "right" }}>
                                        {i + 1}.
                                    </span>
                                    <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                                        <div style={styles.title} className="risk-name">
                                            {r.category}
                                        </div>
                                        <div style={styles.subtitle} title={r.name}>
                                            {r.name}
                                        </div>
                                    </div>
                                </div>

                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <span style={styles.badge(levelColor(lvl))}>{lvl.toUpperCase()}</span>
                                    <span style={{ fontWeight: 700, color: "#0f172a" }}>{r.score}</span>
                                </div>
                            </div>

                            <div style={styles.progressWrap} aria-hidden>
                                <div style={styles.progress((r.score / 25) * 100, accent)} />
                            </div>

                            {isOpen && (
                                <div style={styles.details} className="risk-details">
                                    <div>
                                        <div style={{ fontSize: 11, color: "#64748b" }}>Likelihood</div>
                                        <div>{r.probability}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 11, color: "#64748b" }}>Impact</div>
                                        <div>{r.impact}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 11, color: "#64748b" }}>Owner</div>
                                        <div>{(r.owner || "").trim().replace(/^@+/, "") || "—"}</div>
                                    </div>
                                    <div>
                                        <div style={{ fontSize: 11, color: "#64748b" }}>Status</div>
                                        <div>{r.status || "—"}</div>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// src/App.jsx
import { useEffect, useState } from "react";
import Papa from "papaparse";

import Header from "./components/Header";
import Legend from "./components/Legend";
import HeatmapChart from "./components/HeatmapChart";
import RiskSidebar from "./components/RiskSidebar";
import BreakdownChart from "./components/BreakdownChart";
import { getRiskLevel } from "./components/utils";

import "./styles.css";

function normalizeKey(k) {
    return (k || "")
        .toString()
        .trim()
        .replace(/\uFEFF/g, "")        // remove BOM if present
        .replace(/\s+/g, " ")          // condense whitespace
        .toLowerCase();
}

export default function App() {
    const [risks, setRisks] = useState([]);
    const [, setHeatmapData] = useState(null);
    const [error, setError] = useState(null);
    const [view, setView] = useState("heatmap");
    const [filters, setFilters] = useState({ query: "", level: "all", owner: "all", status: "all" });

    useEffect(() => {
        async function loadCsv() {
            try {
                const resp = await fetch("/risks.csv");
                if (!resp.ok) throw new Error(`Failed to fetch CSV: ${resp.status} ${resp.statusText}`);

                let text = await resp.text();

                // remove BOM if present at start
                text = text.replace(/^\uFEFF/, "");

                const results = Papa.parse(text, {
                    header: true,
                    skipEmptyLines: true,
                    dynamicTyping: false, // we'll parse ints explicitly
                    transformHeader: (h) => normalizeKey(h),
                    transform: (v) => (typeof v === "string" ? v.trim() : v),
                });

                // Debugging info - open console and inspect these if something goes wrong
                console.log("Papa parse meta:", results.meta);
                console.log("Papa parse errors:", results.errors);
                // results.data is array of objects, keys are normalized (lowercased + trimmed)
                // Example: { "category": "..." , "risk": "...", "probability (1-5)": "3", ... }
                const rows = results.data;

                // Map possible header variants to canonical keys
                // If your CSV uses different header names, add them here.
                const keyMap = {
                    category: ["category", "cat"],
                    name: ["risk", "risk name", "title"],
                    probability: ["probability (1-5)", "probability", "p", "likelihood"],
                    impact: ["impact (1-5)", "impact", "i"],
                    score: ["total risk score (=p×i)", "total risk score", "score", "total"],
                    owner: ["owner", "risk owner"],
                    status: ["status", "state"],
                };

                // helper to find which normalized key exists in the parsed row
                const findKey = (row, candidates) =>
                    candidates.find((c) => Object.prototype.hasOwnProperty.call(row, c));

                const parsed = rows.map((row, i) => {
                    // find matching keys
                    const catKey = findKey(row, keyMap.category);
                    const nameKey = findKey(row, keyMap.name);
                    const probKey = findKey(row, keyMap.probability);
                    const impKey = findKey(row, keyMap.impact);
                    const scoreKey = findKey(row, keyMap.score);
                    const ownerKey = findKey(row, keyMap.owner);
                    const statusKey = findKey(row, keyMap.status);

                    const rawProb = probKey ? row[probKey] : "";
                    const rawImp = impKey ? row[impKey] : "";
                    const rawScore = scoreKey ? row[scoreKey] : "";

                    const probability = Number.parseInt(rawProb, 10);
                    const impact = Number.parseInt(rawImp, 10);
                    const score = Number.parseInt(rawScore, 10);

                    return {
                        id: i + 1,
                        raw: row,
                        category: (catKey && row[catKey]) || "Uncategorized",
                        name: (nameKey && row[nameKey]) || (row.risk || "Unnamed risk"),
                        probability: Number.isFinite(probability) ? probability : null,
                        impact: Number.isFinite(impact) ? impact : null,
                        score: Number.isFinite(score) ? score : (Number.isFinite(probability) && Number.isFinite(impact) ? probability * impact : null),
                        owner: (ownerKey && row[ownerKey]) || "",
                        status: (statusKey && row[statusKey]) || "",
                    };
                });

                // filter out rows that don't have valid probability/impact
                const valid = parsed.filter((r) => r.probability && r.impact);

                // Build matrix for heatmap
                const matrix = {};
                for (let p = 1; p <= 5; p++) {
                    for (let i = 1; i <= 5; i++) {
                        matrix[`${p}-${i}`] = { probability: p, impact: i, risks: [] };
                    }
                }

                valid.forEach((r) => {
                    const key = `${r.probability}-${r.impact}`;
                    if (!matrix[key]) {
                        // If values are out of expected range, push to a fallback bucket
                        matrix[`1-1`].risks.push(r);
                    } else {
                        matrix[key].risks.push(r);
                    }
                });

                setRisks(parsed);
                setHeatmapData(matrix);
            } catch (err) {
                console.error(err);
                setError(err.message || String(err));
            }
        }

        loadCsv();
    }, []);

    // Derive filtered risks based on sidebar filters (if any)
    const filteredRisks = (() => {
        const { query, level, owner, status } = filters || {};
        const q = (query || "").trim().toLowerCase();
        let list = [...risks];

        if (q) {
            list = list.filter((r) =>
                [r.name, r.category, r.owner, r.status]
                    .filter(Boolean)
                    .some((v) => String(v).toLowerCase().includes(q))
            );
        }
        if (level && level !== "all") {
            list = list.filter((r) => getRiskLevel(r.score) === level);
        }
        if (owner && owner !== "all") {
            list = list.filter((r) => r.owner === owner);
        }
        if (status && status !== "all") {
            list = list.filter((r) => (r.status || "").trim() === status);
        }
        // Fixed sort: High -> Low
        list.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
        return list;
    })();

    // Build heatmap matrix from the filtered set only so the chart strictly reflects filters
    const filteredHeatmap = (() => {
        const matrix = {};
        for (let p = 1; p <= 5; p++) {
            for (let i = 1; i <= 5; i++) {
                matrix[`${p}-${i}`] = { probability: p, impact: i, risks: [] };
            }
        }

        // Only include risks that have valid probability/impact within the matrix range
        (filteredRisks || []).forEach((r) => {
            const p = r?.probability;
            const i = r?.impact;
            if (!Number.isFinite(p) || !Number.isFinite(i)) return; // skip invalid
            if (p < 1 || p > 5 || i < 1 || i > 5) return; // skip out-of-range
            const key = `${p}-${i}`;
            matrix[key].risks.push(r);
        });

        return matrix;
    })();

    return (
        <div className="container">
            <Header view={view} onChangeView={setView} />
            {error && (
                <div style={{ background: "#ffe6e6", padding: 12, borderRadius: 8, marginTop: 12 }}>
                    <strong>CSV load error:</strong> {error}
                </div>
            )}

            {view === "heatmap" ? (
                <div className="main-content">
                    <div className="chart-section">
                        <div className="axis-label" style={{ textAlign: "center" }}>
                            Impact →
                        </div>

                        {filteredHeatmap ? <HeatmapChart heatmapData={filteredHeatmap} /> : <p>Loading chart...</p>}

                        <div className="axis-label" style={{ textAlign: "center" }}>
                            ← Likelihood
                        </div>

                        <Legend />
                    </div>

                    <RiskSidebar risks={risks} onFilterChange={setFilters} />
                </div>
            ) : (
                <div className="chart-section">
                    {/* Breakdown should reflect overall contributions, independent of Heatmap filters */}
                    <BreakdownChart risks={risks} />
                </div>
            )}
        </div>
    );
}

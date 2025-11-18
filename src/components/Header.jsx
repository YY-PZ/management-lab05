export default function Header({ view = "heatmap", onChangeView = () => {} }) {
    const isHeatmap = view === "heatmap";

    return (
        <div className="header">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
                <div>
                    <h1>{isHeatmap ? "Risk Heatmap" : "Risk Breakdown"}</h1>
                    <p className="subtitle">
                        {isHeatmap
                            ? "Interactive risk assessment matrix - hover over cells to see risk details"
                            : "Stacked distribution of risks by category and severity"}
                    </p>
                </div>

                <div className="toggle-group" role="tablist" aria-label="Select view">
                    <button
                        type="button"
                        className={`toggle-btn ${isHeatmap ? "active" : ""}`}
                        aria-selected={isHeatmap}
                        onClick={() => onChangeView("heatmap")}
                    >
                        Heatmap
                    </button>
                    <button
                        type="button"
                        className={`toggle-btn ${!isHeatmap ? "active" : ""}`}
                        aria-selected={!isHeatmap}
                        onClick={() => onChangeView("breakdown")}
                    >
                        Breakdown
                    </button>
                </div>
            </div>
        </div>
    );
}

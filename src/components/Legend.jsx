export default function Legend() {
    return (
        <div className="legend">
            <div className="legend-item">
                <div className="legend-color" style={{ background: "#27ae60" }} />
                <span>Low Risk (1-9)</span>
            </div>

            <div className="legend-item">
                <div className="legend-color" style={{ background: "#f39c12" }} />
                <span>Medium Risk (10-14)</span>
            </div>

            <div className="legend-item">
                <div className="legend-color" style={{ background: "#e74c3c" }} />
                <span>High Risk (15+)</span>
            </div>
        </div>
    );
}

import { getRiskLevel } from "./utils";

export default function RiskSidebar({ risks }) {
    const sorted = [...risks].sort((a, b) => b.score - a.score);

    return (
        <div className="sidebar">
            <h3>Risk Heat Ranking</h3>

            {sorted.map((r, i) => (
                <div
                    key={r.id}
                    className={`risk-item ${getRiskLevel(r.score)}`}
                    onClick={() =>
                        alert(
                            `${r.category}\n\n${r.name}\n\nScore: ${r.score}\nLikelihood: ${r.probability}\nImpact: ${r.impact}\nOwner: ${r.owner}\nStatus: ${r.status}`
                        )
                    }
                >
                    <div>
                        <span className="risk-number">{i + 1}.</span>
                        <span className="risk-name">{r.category}</span>
                    </div>

                    <div className="risk-details">
                        Likelihood: {r.probability} | Impact: {r.impact} | Score: {r.score}
                    </div>
                </div>
            ))}
        </div>
    );
}

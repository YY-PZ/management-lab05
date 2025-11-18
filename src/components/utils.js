export const getRiskLevel = (score) => {
    if (score >= 15) return "high";
    if (score >= 10) return "medium";
    return "low";
};

export const getColorForScore = (score) => {
    if (score >= 15) return "rgba(231, 76, 60, 0.8)";
    if (score >= 10) return "rgba(243, 156, 18, 0.8)";
    return "rgba(39, 174, 96, 0.8)";
};

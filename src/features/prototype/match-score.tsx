/** `labelled`: the surrounding field already says "Match Score", so only the percentage shows. */
export function MatchScore({ score, labelled = false }: { score: number; labelled?: boolean }) {
  const band = score >= 80 ? "green" : score >= 60 ? "yellow" : score >= 40 ? "orange" : "red";
  return (
    <span className="match-score" data-score-band={band}>
      {labelled ? `${score}%` : `Match Score: ${score}%`}
    </span>
  );
}

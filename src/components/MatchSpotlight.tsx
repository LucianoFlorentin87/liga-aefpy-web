import Link from "next/link";
import type { getUpcomingMatches, getRecentResults } from "@/lib/stats";
import { formatDateBadge, getMatchScore } from "@/lib/format";
import { TeamCrest } from "./TeamCrest";

type Upcoming = Awaited<ReturnType<typeof getUpcomingMatches>>[number];
type Result = Awaited<ReturnType<typeof getRecentResults>>[number];

export function MatchSpotlight({ next, latest }: { next: Upcoming | null; latest?: Result }) {
  const match = next ?? latest;
  if (!match) return null;
  const score = !next && latest ? getMatchScore(latest) : null;
  const team = (side: Upcoming["homeTeam"]) => (
    <div className="match-side">
      <TeamCrest {...side} size={48} />
      <strong>{side.name}</strong>
    </div>
  );

  return (
    <section className="match-spotlight arena-section" aria-label={score ? "Último resultado" : "Próximo partido"}>
      <div className="container-page">
        <h2>{score ? "Último resultado" : "Próximo partido"} <span>Jornada {match.matchday}</span></h2>
        <div className="match-duel">
          {team(match.homeTeam)}
          <div className="match-clock">
            <span>{formatDateBadge(match.date)}</span>
            <b>{score ? `${score.home} – ${score.away}` : match.time}</b>
            {next && <small>Hora de Paraguay</small>}
          </div>
          {team(match.awayTeam)}
        </div>
        <Link className="arena-section-link" href={score ? `/resultados/${match.id}` : "/fixture"}>
          {score ? "Ver partido" : "Ver fixture"}
        </Link>
      </div>
    </section>
  );
}

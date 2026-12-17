import { prisma } from "@/lib/db";
import { getMatchScore, formatDateShort } from "@/lib/format";
import { upcomingScheduleFilter } from "@/lib/matchSchedule";
import Link from "next/link";
import { FaCalendarDays, FaFutbol } from "react-icons/fa6";
export async function Pulse({
  teamId,
  review = false,
  moderate = false,
}: {
  teamId?: string;
  review?: boolean;
  moderate?: boolean;
}) {
  const filter = teamId
    ? { OR: [{ homeTeamId: teamId }, { awayTeamId: teamId }] }
    : {};
  const include = {
    homeTeam: { select: { shortName: true } },
    awayTeam: { select: { shortName: true } },
    goals: { select: { teamId: true } },
  };
  const [next, last, waiting, disputes] = await Promise.all([
    prisma.match.findMany({
      where: {
        AND: [filter, upcomingScheduleFilter()],
        status: { in: ["PROGRAMADO", "REPROGRAMADO"] },
      },
      include,
      take: 3,
      orderBy: [{ date: "asc" }, { time: "asc" }],
    }),
    prisma.match.findMany({
      where: { ...filter, status: "FINALIZADO" },
      include,
      take: 3,
      orderBy: [{ date: "desc" }, { time: "desc" }],
    }),
    review
      ? prisma.leagueRegistration.count({ where: { status: "PENDIENTE" } })
      : 0,
    moderate
      ? prisma.communityResult.count({ where: { state: "disputed" } })
      : 0,
  ]);
  return (
    <>
      {!!(waiting + disputes) && (
        <div className="queue">
          {!!waiting && (
            <Link href="/admin/inscripciones">
              Inscripciones pendientes · {waiting} ↗
            </Link>
          )}
          {!!disputes && (
            <Link href="/admin/comunidad">
              Disputas por resolver · {disputes} ↗
            </Link>
          )}
        </div>
      )}
      <div className="pulse">
        {[next, last].map((list, i) => (
          <section key={i} className="card">
            <h2 className="section-title">
              {i ? <FaFutbol /> : <FaCalendarDays />}
              {i ? "Últimos resultados" : "Próximos partidos"}
            </h2>
            {list.length ? (
              list.map((m) => {
                const score = getMatchScore(m);
                return (
                  <div key={m.id}>
                    <span>{formatDateShort(m.date)}</span>
                    <b>{m.homeTeam.shortName}</b>
                    <strong>
                      {i ? score.home + " – " + score.away : m.time || "vs"}
                    </strong>
                    <b>{m.awayTeam.shortName}</b>
                  </div>
                );
              })
            ) : (
              <p>
                {i
                  ? "Todavía no hay partidos finalizados."
                  : "No hay encuentros programados."}
              </p>
            )}
          </section>
        ))}
      </div>
    </>
  );
}

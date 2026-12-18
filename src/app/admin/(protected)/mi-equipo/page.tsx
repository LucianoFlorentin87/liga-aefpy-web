import {Control} from "@/components/admin/Control"
import { StatCard } from "@/components/admin/StatCard";
import { Pulse } from "@/components/admin/Pulse";
import Link from "next/link";
import { upcomingScheduleFilter } from "@/lib/matchSchedule";
import { formatDateShort } from "@/lib/format";
import type { Metadata } from "next";
import { prisma, getCurrentSeason } from "@/lib/db";
import { requireDelegate } from "@/lib/permissions";
import { MyTeamManager } from "@/components/admin/MyTeamManager";

export const metadata: Metadata = { title: "Mi equipo" };
export const dynamic = "force-dynamic";

export default async function MiEquipoPage() {
  const { teamId } = await requireDelegate();

  const [team, players] = await Promise.all([
    prisma.team.findUniqueOrThrow({ where: { id: teamId } }),
    prisma.player.findMany({
      where: { teamId },
      orderBy: { jerseyNumber: "asc" },
      include: {
        portrait: true,
        efhubCard: true,
        _count: {
          select: {
            goals: true,
            cards: true,
            sanctions: true,
            participations: true,
          },
        },
      },
    }),
  ]);

  const season = await getCurrentSeason();
  const next = await prisma.match.findFirst({
    where: {
      status: { in: ["PROGRAMADO", "REPROGRAMADO"] },
      AND: [
        { OR: [{ homeTeamId: teamId }, { awayTeamId: teamId }] },
        upcomingScheduleFilter(),
      ],
    },
    orderBy: [{ date: "asc" }, { time: "asc" }],
    include: { homeTeam: true, awayTeam: true },
  });
  const activeCount = players.filter(
    (player) => player.status === "ACTIVO",
  ).length;
  return (
    <div className="admin-page-stack">
      <div className="admin-page-heading">
        <p className="arena-overline">Panel del delegado</p>
        <h1>{team.name}</h1>
      </div>
      <Control/>
      <div className="admin-season-strip">
        <div>
          <span>{season.name} / Tu plantel</span>
          <h2>
            {activeCount}{" "}
            {activeCount === 1 ? "jugador activo" : "jugadores activos"}
          </h2>
          <p className="mt-2 text-sm">
            {next
              ? "Próximo partido: " +
                next.homeTeam.shortName +
                " vs " +
                next.awayTeam.shortName +
                " · " +
                formatDateShort(next.date) +
                " · " +
                next.time +
                " h"
              : "No hay próximos encuentros programados para tu equipo."}
          </p>
        </div>
        <Link href={"/equipos/" + team.id}>Ver ficha pública</Link>
      </div>
      <div className="admin-metrics grid grid-cols-3 gap-3">
        {[
          ["Plantel", activeCount],
          ["Goles", players.reduce((n, p) => n + p._count.goals, 0)],
          ["Tarjetas", players.reduce((n, p) => n + p._count.cards, 0)],
        ].map(([label, n]) => (
          <StatCard key={label} label={String(label)} value={n} />
        ))}
      </div>
      <Pulse teamId={teamId} />
      <section className="card delegate-support p-5 space-y-3">
        <h2 className="section-title">Reclamos y reglamento</h2>
        <p className="text-sm">
          Presentá un reclamo privado por naturaleza y artículo, seguí su estado
          o consultá tu constancia de aceptación.
        </p>
        <div className="flex gap-4 flex-wrap">
          <Link
            className="underline font-semibold"
            href="/admin/comite#nuevo-reclamo"
          >
            Presentar reclamo
          </Link>
          <Link className="underline" href="/admin/comite">
            Mis expedientes y resoluciones
          </Link>
          <Link className="underline" href="/admin/aceptar-reglamento">
            Mi aceptación del reglamento
          </Link>
        </div>
      </section>
      <MyTeamManager team={team} players={players} />
    </div>
  );
}

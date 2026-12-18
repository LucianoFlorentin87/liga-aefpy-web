import {Control} from "@/components/admin/Control"
import { Pulse } from "@/components/admin/Pulse";
import Link from "next/link";
import type { Metadata } from "next";
import { prisma, getCurrentSeason } from "@/lib/db";
import { requireAuth } from "@/lib/permissions";
import { can } from "@/lib/permissions";
import { StatCard } from "@/components/admin/StatCard";
import { EmptyState } from "@/components/EmptyState";
import { AdminToolCard } from "@/components/admin/AdminToolCard";
import { ADMIN_NAV, DELEGADO_NAV } from "@/lib/admin-nav";

export const metadata: Metadata = { title: "Resumen" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { session } = await requireAuth();
  if (session.role === "DELEGADO")
    (await import("next/navigation")).redirect("/admin/mi-equipo");
  const season = await getCurrentSeason();

  const [
    teams,
    players,
    matches,
    playedMatches,
    upcomingMatches,
    goals,
    yellowCards,
    redCards,
    users,
    recentActivity,
  ] = await Promise.all([
    prisma.team.count({ where: { status: "ACTIVO" } }),
    prisma.player.count({ where: { status: "ACTIVO" } }),
    prisma.match.count(),
    prisma.match.count({ where: { status: "FINALIZADO" } }),
    prisma.match.count({
      where: { status: { in: ["PROGRAMADO", "REPROGRAMADO"] } },
    }),
    prisma.matchGoal.count(),
    prisma.matchCard.count({ where: { type: "AMARILLA" } }),
    prisma.matchCard.count({ where: { type: "ROJA" } }),
    can(session.role, "usuarios") ? prisma.user.count() : Promise.resolve(null),
    prisma.activityLog.findMany({
      where: can(session.role, "auditoria") ? {} : { userId: session.sub },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  ]);

  const cards = [
    { label: "Equipos", value: teams },
    { label: "Jugadores", value: players },
    { label: "Partidos", value: matches },
    { label: "Partidos jugados", value: playedMatches },
    { label: "Partidos pendientes", value: upcomingMatches },
    { label: "Goles", value: goals },
    { label: "Tarjetas amarillas", value: yellowCards },
    { label: "Tarjetas rojas", value: redCards },
    ...(users !== null ? [{ label: "Usuarios", value: users }] : []),
  ];

  const navGroups =
    session.role === "DELEGADO"
      ? DELEGADO_NAV
      : ADMIN_NAV.map((group) => ({
          ...group,
          items: group.items.filter(
            (item) => !item.resource || can(session.role, item.resource),
          ),
        })).filter((group) => group.items.length > 0);

  const availableAccess = navGroups.flatMap((group) =>
    group.items
      .filter((item) => item.href !== "/admin/dashboard")
      .map((item) => ({
        ...item,
        icon: group.icon,
        category: group.title || "General",
      })),
  );

  const priority =
    season.status === "INSCRIPCION"
      ? [
          "/admin/inscripciones",
          "/admin/ligas",
          "/admin/equipos",
          "/admin/jugadores",
          "/admin/partidos",
          "/admin/resultados",
        ]
      : [
          "/admin/resultados",
          "/admin/partidos",
          "/admin/equipos",
          "/admin/jugadores",
          "/admin/sanciones",
          "/admin/ligas",
          "/admin/inscripciones",
        ];
  const rank = (href: string) => {
    const index = priority.indexOf(href);
    return index < 0 ? priority.length : index;
  };
  const quickAccess = availableAccess
    .sort((a, b) => rank(a.href) - rank(b.href))
    .slice(0, 6);

  return (
    <div className="flex flex-col gap-6">
      <div className="admin-page-heading">
        <p className="arena-overline">Centro de control / {season.name}</p>
        <h1 className="text-xl font-extrabold text-[var(--color-navy-900)]">
          Hola, {session.firstName}
        </h1>
        <p className="text-sm text-[var(--color-gray-500)]">
          Tu liga, de un vistazo. Gestioná equipos, resultados y próximas
          fechas.
        </p>
      </div>

      <Control/>
      <div className="admin-season-strip">
        <div>
          <span>Competición actual</span>
          <h2>{season.name}</h2>
          <div className="admin-progress">
            {matches ? (
              <>
                <progress
                  value={playedMatches}
                  max={matches}
                  aria-label="Progreso de partidos finalizados"
                />
                <span>
                  {playedMatches} de {matches} partidos finalizados
                </span>
              </>
            ) : (
              <span>Todavía no hay partidos cargados.</span>
            )}
          </div>
        </div>
        <strong
          className="progress-ring"
          style={{
            background:
              "conic-gradient(#000096 " +
              (matches ? (100 * playedMatches) / matches : 0) +
              "%,#00009626 0)",
          }}
        >
          <span>
            {matches ? Math.round((100 * playedMatches) / matches) : 0}%
          </span>
        </strong>
        <strong>
          {season.status === "INSCRIPCION" ? "Inscripciones" : "En curso"}
        </strong>
        {can(session.role, "temporadas") ? (
          <Link href="/admin/ligas">Gestionar liga</Link>
        ) : (
          <Link href="/">Ver competición</Link>
        )}
      </div>

      <Pulse
        review={can(session.role, "inscripciones")}
        moderate={session.role === "SUPERADMIN"}
      />
      <div
        className={`admin-metrics grid grid-cols-2 gap-3 ${cards.length === 9 ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}
      >
        {cards.map((c) => (
          <StatCard key={c.label} label={c.label} value={c.value} />
        ))}
      </div>

      {quickAccess.length > 0 && (
        <div>
          <h2 className="section-title mb-2">Accesos rápidos</h2>
          <p className="mb-4 text-xs text-[var(--color-gray-500)]">
            Prioridades de esta etapa. El menú lateral contiene todas las
            secciones disponibles para tu rol.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {quickAccess.map((item) => (
              <AdminToolCard
                key={item.href}
                href={item.href}
                label={item.label}
                icon={item.icon}
                category={item.category}
              />
            ))}
          </div>
        </div>
      )}

      <div className="card p-5">
        <h2 className="section-title mb-3">Actividad reciente</h2>
        {recentActivity.length === 0 ? (
          <EmptyState
            title="Sin datos registrados"
            hint="Todavía no hay actividad en el sistema."
          />
        ) : (
          <ul className="flex flex-col divide-y divide-[var(--color-gray-100)]">
            {recentActivity.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
              >
                <span className="text-[var(--color-gray-800)]">
                  {entry.message}
                </span>
                <span className="shrink-0 text-xs text-[var(--color-gray-500)]">
                  {new Intl.DateTimeFormat("es-PY", {
                    dateStyle: "short",
                    timeStyle: "short",
                  }).format(entry.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

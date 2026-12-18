import { prisma, getCurrentSeason } from "@/lib/db";
import { can, requireAuth, requireDelegate } from "@/lib/permissions";
import { getMatchScore, matchStatusLabel } from "@/lib/format";
import { Console } from "./Console";
import "./control.css";

async function getControlData() {
  const { session } = await requireAuth();
  const team =
    session.role === "DELEGADO" ? (await requireDelegate()).teamId : undefined;
  const manage = can(session.role, "inscripciones");
  const season = await getCurrentSeason();
  const [clubs, matches, players, entries, registration, history, cases] =
    await Promise.all([
      prisma.team.findMany({
        select: { id: true, name: true, shortName: true, logoUrl: true },
        orderBy: { name: "asc" },
      }),
      prisma.match.findMany({
        include: {
          goals: { select: { teamId: true } },
          cards: { select: { teamId: true } },
          participations: { select: { teamId: true } },
        },
        orderBy: [{ date: "asc" }, { time: "asc" }],
      }),
      manage || team
        ? prisma.player.findMany({
            where: { teamId: team },
            select: {
              id: true,
              teamId: true,
              firstName: true,
              lastName: true,
              gameId: true,
              status: true,
              jerseyNumber: true,
              portrait: team ? { select: { image: true } } : false,
              sanctions: { where: { status: "ACTIVA" }, select: { id: true } },
              _count: {
                select: { goals: true, cards: true, participations: true },
              },
            },
            orderBy: { jerseyNumber: "asc" },
          })
        : [],
      manage || team
        ? prisma.panelEntry.findMany({
            where: team ? { teamId: team } : { kind: { not: "Formación" } },
            omit: { evidence: true },
            orderBy: { createdAt: "desc" },
          })
        : [],
      manage
        ? prisma.leagueRegistration.findMany({
            where: { status: "PENDIENTE" },
            select: { id: true, teamName: true },
          })
        : [],
      prisma.activityLog.findMany({
        where: can(session.role, "auditoria") ? {} : { userId: session.sub },
        take: 40,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          message: true,
          createdAt: true,
          user: { select: { username: true } },
        },
      }),
      prisma.committeeCase.count({
        where: {
          seasonId: season.id,
          ...(session.role === "SUPERADMIN"
            ? {}
            : {
                OR: [
                  { applicantId: session.sub },
                  { respondentId: session.sub },
                ],
              }),
          status: { in: ["DEFENSA", "PRUEBAS", "VOTACION"] },
        },
      }),
    ]);
  return {
    team,
    clubs,
    manage,
    season: season.name,
    uid: session.sub,
    registration,
    cases,
    history: history.map((x) => ({
      id: x.id,
      label: x.user?.username || "Sistema",
      text: x.message,
      time: x.createdAt.toISOString(),
    })),
    entries: entries.map((x) => ({
      ...x,
      createdAt: x.createdAt.toISOString(),
    })),
    players: players.map((p) => ({
      id: p.id,
      team: p.teamId,
      name: [p.firstName, p.lastName].filter(Boolean).join(" "),
      num: p.jerseyNumber,
      photo: p.portrait?.image,
      game: p.gameId,
      active: p.status === "ACTIVO",
      ban: !!p.sanctions.length,
      ...p._count,
    })),
    games: matches.map((m) => ({
      id: m.id,
      h: m.homeTeamId,
      a: m.awayTeamId,
      day: m.matchday,
      date: m.date.toISOString().slice(0, 10),
      time: m.time,
      label: matchStatusLabel(m.status),
      open: ["PROGRAMADO", "REPROGRAMADO", "EN_CURSO"].includes(m.status),
      played: ["FINALIZADO", "RESULTADO_ADMINISTRATIVO"].includes(m.status),
      cards: m.cards.map((c) => c.teamId),
      participation: m.participations.map((p) => p.teamId),
      ...getMatchScore(m),
    })),
  };
}
export async function Control() {
  return <Console data={await getControlData()} />;
}
export type ControlData = Awaited<ReturnType<typeof getControlData>>;

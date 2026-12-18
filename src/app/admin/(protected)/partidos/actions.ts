"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requirePermission } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import { matchSchema } from "@/lib/validation";
import { matchStatusLabel } from "@/lib/format";
import { reconcileSanctions } from "@/lib/sanctions";
import { notifyTeamDelegates } from "@/lib/notifications";

export type FormState = { error?: string; success?: string };

function revalidatePublic() {
  revalidatePath("/");
  revalidatePath("/fixture");
  revalidatePath("/resultados");
  revalidatePath("/posiciones");
  revalidatePath("/goleadores");
  revalidatePath("/disciplina");
  revalidatePath("/equipos");
}

export async function createMatchAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const { user: actor } = await requirePermission("partidos");

  const parsed = matchSchema.safeParse({
    matchday: formData.get("matchday"),
    date: formData.get("date"),
    time: formData.get("time"),
    venue: formData.get("venue"),
    homeTeamId: formData.get("homeTeamId"),
    awayTeamId: formData.get("awayTeamId"),
    status: formData.get("status"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const [home, away] = await Promise.all([
    prisma.team.findUnique({ where: { id: parsed.data.homeTeamId } }),
    prisma.team.findUnique({ where: { id: parsed.data.awayTeamId } }),
  ]);
  if (!home || !away) return { error: "Seleccioná equipos válidos." };

  const createdMatch = await prisma.match.create({
    data: {
      matchday: parsed.data.matchday,
      date: new Date(parsed.data.date),
      time: parsed.data.time,
      venue: parsed.data.venue,
      homeTeamId: parsed.data.homeTeamId,
      awayTeamId: parsed.data.awayTeamId,
      status: parsed.data.status,
      notes: parsed.data.notes || null,
    },
  });
  if (parsed.data.status === "FINALIZADO") await reconcileSanctions();

  for (const teamId of new Set([home.id, away.id])) await notifyTeamDelegates({ teamId, type: "CALENDARIO", title: "Nuevo partido programado", body: `${home.name} vs ${away.name} · Jornada ${parsed.data.matchday} · ${parsed.data.time} h. Consultá el fixture para confirmar la fecha.`, href: "/fixture", sourceKey: "match-created:" + createdMatch.id });
  await logActivity(`${actor.firstName} ${actor.lastName} agregó el partido ${home.name} vs ${away.name} (Jornada ${parsed.data.matchday}).`, actor.id);
  revalidatePath("/admin/partidos");
  revalidatePath("/admin/resultados");
  revalidatePublic();
  return { success: "Partido creado." };
}

export async function updateMatchAction(_prevState: FormState, formData: FormData): Promise<FormState> {
  const { user: actor } = await requirePermission("partidos");
  const id = String(formData.get("id"));

  const parsed = matchSchema.safeParse({
    matchday: formData.get("matchday"),
    date: formData.get("date"),
    time: formData.get("time"),
    venue: formData.get("venue"),
    homeTeamId: formData.get("homeTeamId"),
    awayTeamId: formData.get("awayTeamId"),
    status: formData.get("status"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const target = await prisma.match.findUnique({ where: { id } });
  if (!target) return { error: "El partido no existe." };

  const [home, away] = await Promise.all([
    prisma.team.findUnique({ where: { id: parsed.data.homeTeamId } }),
    prisma.team.findUnique({ where: { id: parsed.data.awayTeamId } }),
  ]);
  if (!home || !away) return { error: "Seleccioná equipos válidos." };

  await prisma.match.update({
    where: { id },
    data: {
      matchday: parsed.data.matchday,
      date: new Date(parsed.data.date),
      time: parsed.data.time,
      venue: parsed.data.venue,
      homeTeamId: parsed.data.homeTeamId,
      awayTeamId: parsed.data.awayTeamId,
      status: parsed.data.status,
      notes: parsed.data.notes || null,
    },
  });
  if (parsed.data.status === "FINALIZADO") await reconcileSanctions();

  if (target.date.getTime() !== new Date(parsed.data.date).getTime() || target.time !== parsed.data.time || target.status !== parsed.data.status || target.venue !== parsed.data.venue || target.homeTeamId !== home.id || target.awayTeamId !== away.id) {
    for (const teamId of new Set([target.homeTeamId, target.awayTeamId, home.id, away.id])) await notifyTeamDelegates({ teamId, type: parsed.data.status === "FINALIZADO" ? "RESULTADO" : "CALENDARIO", title: "Cambio en un partido", body: `${home.name} vs ${away.name} · Jornada ${parsed.data.matchday}. Estado: ${matchStatusLabel(parsed.data.status)}. Horario: ${parsed.data.time} h.`, href: "/fixture", sourceKey: "match-updated:" + id + ":" + Date.now() });
  }
  await logActivity(`${actor.firstName} ${actor.lastName} actualizó el partido ${home.name} vs ${away.name} · F${target.matchday} ${target.date.toISOString().slice(0,10)} ${target.time} ${target.venue} ${target.status} → F${parsed.data.matchday} ${parsed.data.date} ${parsed.data.time} ${parsed.data.venue} ${parsed.data.status}.`, actor.id);
  revalidatePath("/admin/partidos");
  revalidatePath(`/admin/partidos/${id}`);
  revalidatePath("/admin/resultados");
  revalidatePublic();
  return { success: "Partido actualizado." };
}

export async function deleteMatchAction(formData: FormData): Promise<void> {
  const { user: actor } = await requirePermission("partidos");
  const id = String(formData.get("id"));

  const target = await prisma.match.findUnique({
    where: { id },
    include: { homeTeam: true, awayTeam: true, _count: { select: { goals: true, cards: true } } },
  });
  if (!target) return;
  if (target._count.goals > 0 || target._count.cards > 0) return; // hay que suspender/reprogramar, no eliminar

  await prisma.match.delete({ where: { id } });
  for (const teamId of [target.homeTeamId, target.awayTeamId]) await notifyTeamDelegates({ teamId, type: "CALENDARIO", title: "Partido retirado del fixture", body: `${target.homeTeam.name} vs ${target.awayTeam.name} fue retirado del calendario.`, href: "/fixture", sourceKey: "match-deleted:" + id });
  await logActivity(`${actor.firstName} ${actor.lastName} eliminó el partido ${target.homeTeam.name} vs ${target.awayTeam.name}.`, actor.id);
  revalidatePath("/admin/partidos");
  revalidatePath("/admin/resultados");
  revalidatePublic();
}

export type BulkFormState = { error?: string; success?: string };

export async function deleteMatchesAction(_prevState: BulkFormState, formData: FormData): Promise<BulkFormState> {
  const { user: actor } = await requirePermission("partidos");
  const ids = formData.getAll("ids").map(String);
  if (ids.length === 0) return { error: "No seleccionaste ningún partido." };

  const targets = await prisma.match.findMany({
    where: { id: { in: ids } },
    include: { _count: { select: { goals: true, cards: true } } },
  });
  const deletable = targets.filter((m) => m._count.goals === 0 && m._count.cards === 0);
  const skipped = targets.length - deletable.length;

  if (deletable.length > 0) {
    await prisma.match.deleteMany({ where: { id: { in: deletable.map((m) => m.id) } } });
    await logActivity(`${actor.firstName} ${actor.lastName} eliminó ${deletable.length} partido(s) en lote.`, actor.id);
    revalidatePath("/admin/partidos");
    revalidatePath("/admin/resultados");
    revalidatePublic();
  }

  if (skipped > 0) {
    return {
      error:
        deletable.length > 0
          ? `Se eliminaron ${deletable.length}. ${skipped} no se pudieron eliminar porque ya tienen goles o tarjetas cargadas.`
          : `Ninguno se pudo eliminar: ${skipped} ya tiene(n) goles o tarjetas cargadas.`,
    };
  }
  return { success: `${deletable.length} partido(s) eliminado(s).` };
}

const BULK_STATUSES = ["PROGRAMADO", "EN_CURSO", "FINALIZADO", "SUSPENDIDO", "REPROGRAMADO"] as const;

export async function updateMatchesStatusAction(_prevState: BulkFormState, formData: FormData): Promise<BulkFormState> {
  const { user: actor } = await requirePermission("partidos");
  const ids = formData.getAll("ids").map(String);
  const status = String(formData.get("status"));

  if (ids.length === 0) return { error: "No seleccionaste ningún partido." };
  if (!BULK_STATUSES.includes(status as (typeof BULK_STATUSES)[number])) return { error: "Estado inválido." };

  const changedMatches = await prisma.match.findMany({ where: { id: { in: ids }, status: { not: status as (typeof BULK_STATUSES)[number] } }, include: { homeTeam: true, awayTeam: true } });
  await prisma.match.updateMany({ where: { id: { in: ids } }, data: { status: status as (typeof BULK_STATUSES)[number] } });
  for (const match of changedMatches) {
    for (const teamId of [match.homeTeamId, match.awayTeamId]) await notifyTeamDelegates({
      teamId, type: status === "FINALIZADO" ? "RESULTADO" : "CALENDARIO",
      title: "Estado de partido actualizado",
      body: `${match.homeTeam.name} vs ${match.awayTeam.name}: ${matchStatusLabel(status)}.`,
      href: "/fixture", sourceKey: "match-bulk-status:" + match.id + ":" + status + ":" + Date.now(),
    });
  }
  if (status === "FINALIZADO") await reconcileSanctions();
  await logActivity(
    `${actor.firstName} ${actor.lastName} cambió el estado de ${ids.length} partido(s) en lote a "${matchStatusLabel(status)}".`,
    actor.id,
  );
  revalidatePath("/admin/partidos");
  revalidatePath("/admin/resultados");
  revalidatePublic();
  return { success: `Estado actualizado en ${ids.length} partido(s).` };
}

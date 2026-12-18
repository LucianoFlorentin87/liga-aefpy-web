"use server";
import {
  requireAuth,
  requireDelegate,
  requirePermission,
} from "@/lib/permissions";
import { prisma, getCurrentSeason } from "@/lib/db";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { reviewLeagueRegistration } from "@/app/admin/(protected)/inscripciones/actions";

export async function operate(form: FormData) {
  const field = (k: string) => String(form.get(k) || "").trim();
  const { session } = await requireAuth();
  const { id: seasonId, status: phase } = await getCurrentSeason();
  if (phase === "FINALIZADA") return "Esta edición está cerrada.";
  const userId = session.sub;
  const action = field("action"),
    body = field("body").slice(0, 800),
    id = field("id");
  const ids = [...new Set(form.getAll("ids").map(String))];
  const log = (message: string) => ({ userId, message });
  const done = (msg: string) => {
    revalidatePath("/admin", "layout");
    return msg;
  };
  if (
    action === "Solicitud" ||
    action === "Resultado" ||
    action === "Formación" ||
    action === "Carnet"
  ) {
    const { teamId } = await requireDelegate();
    if (action === "Carnet") {
      const p = await prisma.player.findFirstOrThrow({ where: { id, teamId } });
      if (body.length > 48) return "Revisá el ID.";
      await prisma.$transaction([
        prisma.player.update({
          where: { id, teamId },
          data: { gameId: body || null },
        }),
        prisma.activityLog.create({
          data: log(
            "ID de juego · " +
              p.firstName +
              " (" +
              id +
              "): " +
              (p.gameId || "sin ID") +
              " → " +
              (body || "sin ID"),
          ),
        }),
      ]);
      return done("Carnet actualizado.");
    }
    let evidence: string | null = null,
      subject = "Consulta",
      text = body;
    if (action === "Resultado") {
      const match = await prisma.match.findFirst({
        where: {
          id,
          OR: [{ homeTeamId: teamId }, { awayTeamId: teamId }],
          status: { in: ["PROGRAMADO", "REPROGRAMADO", "EN_CURSO"] },
        },
      });
      if (
        !match ||
        !/^\d{1,2}$/.test(field("home")) ||
        !/^\d{1,2}$/.test(field("away"))
      )
        return "Revisá el partido y el marcador.";
      const file = form.get("file");
      if (!(file instanceof File) || !file.size || file.size > 4000000)
        return "Elegí una captura de hasta 4 MB.";
      try {
        const pic = sharp(Buffer.from(await file.arrayBuffer()), {
          limitInputPixels: 20000000,
        });
        if (
          !["png", "jpeg", "webp"].includes((await pic.metadata()).format || "")
        )
          return "Usá PNG, JPG o WebP.";
        evidence =
          "data:image/jpeg;base64," +
          (
            await pic
              .rotate()
              .resize({ width: 1440, withoutEnlargement: true })
              .jpeg({ quality: 83 })
              .toBuffer()
          ).toString("base64");
      } catch {
        return "No se pudo leer la captura.";
      }
      subject = id;
      text = Number(field("home")) + " – " + Number(field("away")) + " " + body;
      if (
        await prisma.panelEntry.count({
          where: { teamId, subject, kind: action, state: "Pendiente" },
        })
      )
        return "Ya hay un resultado pendiente de revisión.";
    } else if (action === "Formación") {
      const list = form.getAll("slot").map(String);
      const chosen = list.filter(Boolean);
      if (
        list.length !== 11 ||
        !chosen.length ||
        (await prisma.player.count({
          where: {
            teamId,
            id: { in: chosen },
            status: "ACTIVO",
            sanctions: { none: { status: "ACTIVA" } },
          },
        })) !== chosen.length
      )
        return "Elegí jugadores habilitados sin repetirlos.";
      text = JSON.stringify(list);
      subject = "4-3-3";
    } else if (!body) return "Escribí tu solicitud.";
    await prisma.$transaction(async (tx) => {
      const entry = await tx.panelEntry.create({
        data: {
          seasonId,
          teamId,
          author: userId,
          subject,
          kind: action,
          body: text,
          evidence,
          state: action === "Formación" ? "Guardada" : "Pendiente",
        },
      });
      await tx.activityLog.create({
        data: log(
          action +
            " · " +
            teamId +
            " · " +
            entry.id +
            (action === "Resultado"
              ? " · " + text.split(" ").slice(0, 3).join(" ")
              : ""),
        ),
      });
      if (action !== "Formación") {
        const staff = await tx.user.findMany({
          where: {
            status: "ACTIVO",
            role: { key: { in: ["ADMINISTRADOR", "SUPERADMIN"] } },
          },
          select: { id: true },
        });
        await tx.notification.createMany({
          data: staff.map((u) => ({
            recipientId: u.id,
            type: "COMUNICADO" as const,
            title: action + " pendiente",
            body: "Revisá el envío del delegado en el centro de gestión.",
            href: "/admin/dashboard#gestion",
          })),
        });
      }
    });
    return done(
      action === "Formación" ? "Formación guardada." : "Enviado para revisión.",
    );
  }
  await requirePermission("inscripciones");
  if (action === "Responder") {
    const state = field("state");
    if (!body || !["Validado", "Observado", "Respondida"].includes(state))
      return "Indicá la resolución y una respuesta.";
    await prisma.$transaction(async (tx) => {
      const entry = await tx.panelEntry.update({
        where: {
          id,
          state: "Pendiente",
          kind: state === "Respondida" ? "Solicitud" : "Resultado",
        },
        data: { state, answer: body },
      });
      await tx.activityLog.create({
        data: log(
          entry.kind + " " + id + " · Pendiente → " + state + " · " + body,
        ),
      });
      const recipient = await tx.user.findFirst({
        where: { id: entry.author, teamId: entry.teamId, status: "ACTIVO" },
      });
      if (recipient)
        await tx.notification.create({
          data: {
            recipientId: entry.author,
            type: "COMUNICADO",
            title: entry.kind + " · " + state,
            body,
            href: "/admin/mi-equipo#gestion",
          },
        });
    });
    return done("Respuesta registrada y enviada.");
  }
  if (!ids.length || ids.length > 100)
    return "Seleccioná entre 1 y 100 elementos.";
  if (action === "Aprobar") {
    let count = 0;
    for (const registrationId of ids) {
      if (
        !(await prisma.leagueRegistration.count({
          where: { id: registrationId, status: "PENDIENTE" },
        }))
      )
        continue;
      const data = new FormData();
      data.set("registrationId", registrationId);
      data.set("decision", "APROBAR");
      if ((await reviewLeagueRegistration({}, data)).success) count++;
    }
    return done(
      "Inscripciones aprobadas: " + count + " de " + ids.length + ".",
    );
  }
  if (action === "Comunicar" && body) {
    const recipients = await prisma.user.findMany({
      where: {
        teamId: { in: ids },
        team: { seasonId },
        status: "ACTIVO",
        role: { key: "DELEGADO" },
      },
      select: { id: true },
    });
    if (!recipients.length) return "No hay delegados activos en esos equipos.";
    await prisma.$transaction([
      prisma.notification.createMany({
        data: recipients.map((u) => ({
          recipientId: u.id,
          type: "COMUNICADO" as const,
          title: "Comunicado de la liga",
          body,
        })),
      }),
      prisma.activityLog.create({
        data: log(
          "Comunicado enviado a " +
            recipients.length +
            " delegados · " +
            ids.join(", "),
        ),
      }),
    ]);
    return done("Delegados notificados: " + recipients.length);
  }
  if (action === "Plantel") {
    await requirePermission("jugadores");
    const status = field("status");
    if (status !== "ACTIVO" && status !== "INACTIVO")
      return "Revisá el estado.";
    await prisma.$transaction(async (tx) => {
      const players = await tx.player.findMany({
        where: {
          id: { in: ids },
          status: { in: ["ACTIVO", "INACTIVO"] },
          sanctions: { none: { status: "ACTIVA" } },
        },
      });
      if (players.length !== ids.length) throw Error("Revisar sanciones");
      for (const p of players) {
        if (
          status === "ACTIVO" &&
          (await tx.player.count({
            where: {
              teamId: p.teamId,
              jerseyNumber: p.jerseyNumber,
              status: "ACTIVO",
              NOT: { id: p.id },
            },
          }))
        )
          throw Error("Dorsal duplicado");
        await tx.player.update({
          where: { id: p.id, status: p.status },
          data: { status },
        });
        await tx.activityLog.create({
          data: log(
            p.firstName + " (" + p.id + ") · " + p.status + " → " + status,
          ),
        });
      }
    });
    return done("Plantel actualizado.");
  }
  return "Revisá los datos.";
}

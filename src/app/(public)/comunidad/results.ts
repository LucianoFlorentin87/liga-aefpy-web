"use server";
import { prisma } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { audience, platforms } from "./data";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { notifyPlayers } from "./push";
import sharp from "sharp";

function goals(data: FormData, key: string) {
  const raw = String(data.get(key) ?? "");
  if (!/^\d{1,2}$/.test(raw)) throw Error("Marcador incorrecto");
  return Number(raw);
}
export async function roomUpdate(match: string, code: string | null) {
  const { id, visible } = await audience();
  if (!id) return false;
  return prisma.$transaction(
    async (tx) => {
      const e = await tx.meetup.findFirst({
        where: {
          id: match,
          platform: { in: platforms },
          cancelled: false,
          tournament: false,
          ends: { gt: new Date() },
          entries: { every: { gamer: visible }, some: { gamerId: id } },
          result: null,
        },
        include: { entries: true },
      });
      if (!e || e.entries.length !== 2) return false;
      if (code === null) {
        await tx.entry.update({
          where: { meetupId_gamerId: { meetupId: match, gamerId: id } },
          data: { ready: !e.entries.find((a) => a.gamerId === id)?.ready },
        });
      } else {
        if (
          (e.roomCreatorId !== null && e.roomCreatorId !== id) ||
          typeof code !== "string" ||
          !/^[-a-zA-Z0-9]{3,20}$/.test(code)
        )
          return false;
        await tx.meetup.update({
          where: { id: match },
          data: { roomCode: code, roomCreatorId: id },
        });
        await tx.entry.updateMany({
          where: { meetupId: match },
          data: { ready: false },
        });
      }
      return true;
    },
    { isolationLevel: "Serializable" },
  );
}

export async function reportScore(data: FormData) {
  const { id, visible } = await audience();
  if (!id) redirect("/cuenta/login?comunidad=1");
  const meetupId = String(data.get("match")),
    op = String(data.get("op"));
  let rival = "";
  try {
    let evidence: string | undefined;
    const file = data.get("proof");
    if (file instanceof File && file.size) {
      if (
        file.size > 2000000 ||
        !["image/jpeg", "image/png", "image/webp"].includes(file.type)
      )
        throw Error();
      const img = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 20000000,
      });
      if (
        !["png", "jpeg", "webp"].includes((await img.metadata()).format ?? "")
      )
        throw Error();
      evidence =
        "data:image/webp;base64," +
        (
          await img
            .rotate()
            .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
            .webp()
            .toBuffer()
        ).toString("base64");
    }
    await prisma.$transaction(
      async (tx) => {
        const now = new Date();
        const e = await tx.meetup.findFirst({
          where: {
            id: meetupId,
            cancelled: false,
            tournament: false,
            starts: { lte: now },
            platform: { in: platforms },
            entries: { every: { gamer: visible }, some: { gamerId: id } },
          },
          include: { entries: true, result: true },
        });
        if (!e || e.entries.length !== 2) throw Error();
        const awayId = e.entries.find((a) => a.gamerId !== e.hostId)!.gamerId;
        rival = id === e.hostId ? awayId : e.hostId;
        if (op === "confirm" || op === "dispute") {
          if (
            !e.result ||
            e.result.reporter === id ||
            e.result.state !== "pending"
          )
            throw Error();
          await tx.communityResult.update({
            where: { meetupId },
            data:
              op === "confirm"
                ? { state: "confirmed", confirmedAt: now }
                : { state: "disputed", incident: "Marcador rechazado" },
          });
        } else {
          if (e.result || !["score", "absence", "quit"].includes(op))
            throw Error();
          if (op === "absence" && e.ends > now && +now - +e.starts < 15 * 60000)
            throw Error();
          const incident =
            op === "absence"
              ? "Incomparecencia"
              : op === "quit"
                ? "Abandono"
                : null;
          await tx.communityResult.create({
            data: {
              meetupId,
              reporter: id,
              awayId,
              home: incident ? 0 : goals(data, "home"),
              away: incident ? 0 : goals(data, "away"),
              evidence,
              incident,
              state: incident ? "disputed" : "pending",
              offender: incident ? rival : null,
            },
          });
        }
      },
      { isolationLevel: "Serializable" },
    );
  } catch {
    redirect(
      "/comunidad?aviso=" +
        encodeURIComponent(
          "No se pudo registrar. Revisá el estado del partido y la captura.",
        ) +
        "#perfil",
    );
  }
  after(() =>
    notifyPlayers(
      [rival],
      "Hay novedades en el resultado de tu amistoso.",
      "perfil",
      id,
    ),
  );
  revalidatePath("/comunidad");
  redirect(
    "/comunidad?aviso=" +
      encodeURIComponent("Resultado actualizado. Revisá Mi perfil.") +
      "#perfil",
  );
}

export async function moderate(data: FormData) {
  const staff = await requireActiveUser();
  if (staff?.session.role !== "SUPERADMIN") throw Error("Acceso restringido");
  const id = String(data.get("target")),
    op = String(data.get("op"));
  if (op === "suspendDays") {
    const days = Number(data.get("days"));
    if (![0, 1, 3, 7, 30].includes(days)) throw Error("Duración inválida");
    await prisma.$transaction(async (tx) => {
      const gamer = await tx.gamer.update({
        where: { id },
        data: {
          suspendedUntil: days ? new Date(Date.now() + 86400000 * days) : null,
          availableUntil: null,
        },
      });
      await tx.activityLog.create({
        data: {
          userId: staff.user.id,
          message:
            "Comunidad · " +
            gamer.alias +
            (days
              ? " · Suspensión de " + days + " días"
              : " · Suspensión levantada"),
        },
      });
    });
  } else {
    const note = String(data.get("note") ?? "").trim();
    if (
      !note ||
      note.length > 240 ||
      !["resolve", "void", "penalty"].includes(op)
    )
      throw Error("Revisá la decisión");
    await prisma.$transaction(
      async (tx) => {
        const r = await tx.communityResult.findUnique({
          where: { meetupId: id },
          include: { meetup: true },
        });
        if (
          !r ||
          r.state !== "disputed" ||
          r.meetup.cancelled ||
          [r.awayId, r.meetup.hostId].includes("staff:" + staff.user.id)
        )
          throw Error("Caso no disponible");
        const penalty = op === "penalty";
        if (penalty && !r.offender) throw Error("Falta infractor");
        const homeLost = r.offender === r.meetup.hostId;
        await tx.communityResult.update({
          where: { meetupId: id },
          data: {
            state: op === "void" ? "void" : "confirmed",
            home: penalty ? (homeLost ? 0 : 3) : goals(data, "home"),
            away: penalty ? (homeLost ? 3 : 0) : goals(data, "away"),
            offender: penalty ? r.offender : null,
            moderator: staff.user.id,
            decision: note,
            confirmedAt: op === "void" ? null : new Date(),
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
  }
  revalidatePath("/admin/comunidad");
  revalidatePath("/comunidad");
}

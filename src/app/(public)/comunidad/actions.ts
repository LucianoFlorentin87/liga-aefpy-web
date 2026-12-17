"use server";
import { redirect } from "next/navigation";
import {after} from "next/server";
import {notifyPlayers} from "./push";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { prisma } from "@/lib/db";
import { compatible, canPlay, supportedDevices } from "./platforms";
import { viewer, platforms } from "./data";
import { bracket, formats, knockout } from "./bracket";

class Invalid extends Error {}
function check(
  ok: unknown,
  message = "Revisá los datos de la solicitud.",
): asserts ok {
  if (!ok) throw new Invalid(message);
}

export async function change(form: FormData) {
  const { id, admin } = await viewer();
  const value = (key: string) => String(form.get(key) ?? "").trim();
  const op = value("op"),
    target = value("target");
  const tab = ["jugadores", "amistosos", "torneos", "perfil"].includes(
    value("tab"),
  )
    ? value("tab")
    : "jugadores";
  let message = "Cambios guardados.";
  const jobs:(()=>Promise<void>)[]=[];
  try {
    const field = (key: string, max: number, min = 1) => {
      const v = value(key);
      check(v.length >= min && v.length <= max);
      return v;
    };
    const now = new Date();
    if (!id && !admin) redirect("/cuenta/login?comunidad=1");
    if (op === "suspend" || op === "restore" || op === "dismiss") {
      check(admin);
      if (op === "dismiss")
        await prisma.gamerLink.deleteMany({
          where: {
            targetId: target,
            authorId: value("author"),
            kind: "report",
          },
        });
      else
        await prisma.gamer.update({
          where: { id: target },
          data: { suspended: op === "suspend", availableUntil: null },
        });
    } else {
      if (!id) redirect("/cuenta/login?comunidad=1");
      const me = await prisma.gamer.findUnique({ where: { id } });
      check(!me?.suspended && !(me?.suspendedUntil && me.suspendedUntil>now), "Tu perfil está suspendido.");
      if (op === "profile") {
        const selected = platforms.filter((p) =>
          form.getAll("platform").includes(p),
        );
        check(selected.length, "Elegí al menos una plataforma.");
        const division = Number(value("division"));
        check(Number.isInteger(division) && division >= 0 && division <= 10);
        let photo = value("remove")
          ? null
          : (undefined as string | null | undefined);
        const file = form.get("photo");
        if (file instanceof File && file.size) {
          check(
            file.size < 900000 &&
              ["image/jpeg", "image/png", "image/webp"].includes(file.type),
            "Usá una imagen JPG, PNG o WebP de menos de 900 KB.",
          );
          const image = sharp(Buffer.from(await file.arrayBuffer()), {
            limitInputPixels: 20000000,
          });
          check(
            ["jpeg", "png", "webp"].includes(
              (await image.metadata()).format ?? "",
            ),
          );
          photo =
            "data:image/webp;base64," +
            (await image.rotate().resize(144, 144).webp().toBuffer()).toString(
              "base64",
            );
        }
        let banner:string|null|undefined=value("removeBanner")?null:undefined;
        const bannerFile=form.get("banner");
        if(bannerFile instanceof File && bannerFile.size){
          check(bannerFile.size<900000&&["image/jpeg","image/png","image/webp"].includes(bannerFile.type),"Usá una imagen JPG, PNG o WebP de menos de 900 KB.");
          const img=sharp(Buffer.from(await bannerFile.arrayBuffer()),{limitInputPixels:20000000});
          check(["jpeg","png","webp"].includes((await img.metadata()).format??""));
          banner="data:image/webp;base64,"+(await img.rotate().resize(720,300).webp().toBuffer()).toString("base64");
        }
        const data = {
          banner,favoriteTeam:field("favoriteTeam",45,0),formation:field("formation",20,0),playStyle:field("playStyle",50,0),bio:field("bio",180,0),
          alias: field("alias", 24, 2),
          gameId: field("gameId", 48, 2),
          country: field("country", 40),
          city: field("city", 40, 0),
          hours: field("hours", 60),
          division,
          platforms: selected,
          photo,
          availableUntil: value("available")
            ? new Date(now.getTime() + 7200000)
            : null,
        };
        await prisma.gamer.upsert({
          where: { id },
          create: {
            id,
            ...data,
            ...(id.startsWith("fan:")
              ? { fanId: id.slice(4) }
              : { staffId: id.slice(6) }),
          },
          update: data,
        });
        message = "Perfil guardado. Ya figurás en Jugadores.";
      } else {
        check(
          me && supportedDevices(me.platforms).length,
          "Primero completá tu perfil gamer.",
        );
        const imageFile = form.get("cover");
        let cover: string | undefined;
        if (op === "cup" && imageFile instanceof File && imageFile.size) {
          check(
            imageFile.size < 900000 &&
              ["image/jpeg", "image/png", "image/webp"].includes(
                imageFile.type,
              ),
            "Usá una imagen JPG, PNG o WebP de menos de 900 KB.",
          );
          const image = sharp(Buffer.from(await imageFile.arrayBuffer()), {
            limitInputPixels: 20000000,
          });
          check(
            ["jpeg", "png", "webp"].includes(
              (await image.metadata()).format ?? "",
            ),
          );
          cover =
            "data:image/webp;base64," +
            (
              await image
                .rotate()
                .resize(720, 270)
                .webp({ quality: 76 })
                .toBuffer()
            ).toString("base64");
        }
        await prisma.$transaction(
          async (tx) => {
            const hidden = async (ids: string[]) =>
              await tx.gamerLink.count({
                where: {
                  kind: "block",
                  OR: [
                    { authorId: id, targetId: { in: ids } },
                    { targetId: id, authorId: { in: ids } },
                  ],
                },
              });
            if (op === "quick") {
              const platform = supportedDevices(me.platforms)[0];
              const busy = await tx.meetup.findMany({
                where: {
                  cancelled: false,
                  tournament: false,
                  ends: { gt: now },
                  OR: [
                    { hostId: id },
                    { guestId: id },
                    { entries: { some: { gamerId: id } } },
                  ],
                },
                select: {
                  guestId: true,
                  entries: { select: { gamerId: true } },
                },
              });
              const excluded = [
                id,
                ...busy.flatMap((m) => [
                  m.guestId ?? "",
                  ...m.entries.map((e) => e.gamerId),
                ]),
              ];
              const players = await tx.gamer.findMany({
                where: {
                  id: { notIn: excluded },
                  availableUntil: { gt: now },
                  OR:[{suspendedUntil:null},{suspendedUntil:{lte:now}}],
                  suspended: false,
                  outgoing: { none: { kind: "block", targetId: id } },
                  incoming: { none: { kind: "block", authorId: id } },
                  platforms: { hasSome: compatible(platform) },
                  entries: {
                    none: {
                      meetup: {
                        cancelled: false,
                        champion: null,
                        starts: { lte: now },
                        ends: { gt: now },
                      },
                    },
                  },
                },
                select: { id: true, division: true },
                orderBy: { lastSeen: { sort: "desc", nulls: "last" } },
              });
              const distance = (d: number) =>
                me.division && d ? Math.abs(d - me.division) : 10;
              const rival = players.sort(
                (a, b) => distance(a.division) - distance(b.division),
              )[0];
              check(
                rival,
                "No hay rivales disponibles sin invitación pendiente.",
              );
              check(
                (await tx.meetup.count({
                  where: { hostId: id, cancelled: false, ends: { gt: now } },
                })) < 10,
                "Ya tenés diez convocatorias vigentes.",
              );
              await tx.meetup.create({
                data: {
                  hostId: id,
                  guestId: rival.id,
                  platform,
                  tournament: false,
                  starts: now,
                  ends: new Date(+now + 1800000),
                  capacity: 2,
                  title: "Jugá ahora · " + me.alias,
                  rules:
                    "Amistoso rápido. Coordiná la sala por chat al aceptar.",
                  entries: { create: { gamerId: id } },
                },
              });
              jobs.push(()=>notifyPlayers([rival.id],"Recibiste una invitación para jugar.","perfil",id));
              message = "Invitación enviada. Revisá Mi perfil.";
              return;
            }
            if (
              [
                "block",
                "unblock",
                "favorite",
                "remove",
                "report",
                "invite",
              ].includes(op)
            ) {
              check(
                target !== id &&
                  (await tx.gamer.findUnique({ where: { id: target } })),
              );
              const kind =
                op === "unblock" ? "block" : op === "remove" ? "favorite" : op;
              const key = { authorId: id, targetId: target, kind };
              if (op === "unblock" || op === "remove") {
                await tx.gamerLink.deleteMany({ where: key });
                return;
              }
              if (op === "block") {
                await tx.gamerLink.deleteMany({
                  where: {
                    kind: "favorite",
                    OR: [
                      { authorId: id, targetId: target },
                      { authorId: target, targetId: id },
                    ],
                  },
                });
                await tx.meetup.updateMany({
                  where: {
                    result: null,
                    ends: { gt: now },
                    OR: [
                      { hostId: id, guestId: target },
                      { hostId: target, guestId: id },
                    ],
                  },
                  data: { cancelled: true },
                });
              } else check(!(await hidden([target])));
              if (op !== "invite") {
                const reason = op === "report" ? field("reason", 300, 4) : null;
                await tx.gamerLink.upsert({
                  where: { authorId_targetId_kind: key },
                  create: { ...key, reason },
                  update: { reason },
                });
                message =
                  op === "report"
                    ? "Reporte enviado a la administración."
                    : op === "block"
                      ? "Jugador bloqueado."
                      : "Jugador agregado a favoritos.";
                return;
              }
            }
            if (["invite", "friendly", "cup"].includes(op)) {
              const platform = value("platform"),
                tournament = op === "cup";
              check(
                platforms.includes(platform) && me.platforms.includes(platform),
              );
              if (op === "invite")
                check(
                  await tx.gamer.findFirst({
                    where: {
                      id: target,
                      suspended: false,
                      OR:[{suspendedUntil:null},{suspendedUntil:{lte:now}}],
                      platforms: { hasSome: compatible(platform) },
                    },
                  }),
                  "Elegí una plataforma compatible con tu rival.",
                );
              const starts = new Date(value("starts") + "-03:00"),
                ends = new Date(value("ends") + "-03:00");
              check(
                starts.getTime() >= now.getTime() - 60000 &&
                  ends > starts &&
                  ends.getTime() - starts.getTime() <=
                    (tournament ? 30 : 1) * 86400000,
                "Revisá el horario. Máximo 24 h para amistosos y 30 días para torneos.",
              );
              const roomCode = tournament ? null : value("roomCode").trim() || null;
              check(!roomCode || /^[-a-zA-Z0-9]{3,20}$/.test(roomCode), "El código debe tener entre 3 y 20 letras, números o guiones.");
              const capacity = tournament ? Number(value("capacity")) : 2;
              if (tournament)
                check(
                  formats.includes(value("format")) &&
                    value("prize").length <= 90,
                );
              check(
                Number.isInteger(capacity) && capacity >= 2 && capacity <= 64,
              );
              check(
                (await tx.meetup.count({
                  where: { hostId: id, cancelled: false, ends: { gt: now } },
                })) < 10,
                "Ya tenés diez convocatorias vigentes.",
              );
              await tx.meetup.create({
                data: {
                  hostId: id,
                  guestId: op === "invite" ? target : null,
                  roomCode,
                  roomCreatorId: roomCode ? id : null,
                  platform,
                  tournament,
                  ...(tournament
                    ? {
                        cover,
                        format: value("format"),
                        prize: value("prize") || null,
                      }
                    : {}),
                  starts,
                  ends,
                  capacity,
                  title: field("title", 64, 3),
                  rules: field("rules", 350),
                  entries: { create: { gamerId: id } },
                },
              });
              if(tournament)jobs.push(()=>notifyPlayers(null,"Hay un torneo nuevo con inscripciones abiertas.","torneos",id));
              if(op==="invite")jobs.push(()=>notifyPlayers([target],"Recibiste una invitación para jugar.","perfil",id));
              message =
                op === "invite"
                  ? "Invitación enviada. Revisá Mi perfil."
                  : "Convocatoria publicada.";
              return;
            }
            const event = await tx.meetup.findUnique({
              where: { id: target },
              include: { entries: true, host: true,result:{select:{state:true}} },
            });
            check(
              event && !event.cancelled && platforms.includes(event.platform),
            );
            const member = event.entries.some((e) => e.gamerId === id);
            const key = { meetupId: target, gamerId: id };
            if (op === "winner") {
              const winner = value("winner");
              check(
                event.tournament &&
                  event.hostId === id &&
                  event.starts <= now &&
                  !event.champion &&
                  event.entries.length >= 2 &&
                  event.entries.some((e) => e.gamerId === winner),
              );
              const winners = [...event.winners];
              let champion: string | null = winner;
              if (event.format === knockout) {
                const index = Number(value("index"));
                const pair = bracket(event.entries, winners)
                  .flat()
                  .find((p) => p.index === index);
                check(
                  pair &&
                    !pair.winner &&
                    pair.left &&
                    pair.right &&
                    [pair.left, pair.right].includes(winner),
                );
                while (winners.length <= index) winners.push("");
                winners[index] = winner;
                champion =
                  bracket(event.entries, winners).at(-1)?.[0].winner ?? null;
              }
              await tx.meetup.update({
                where: { id: target },
                data: { winners, champion },
              });
              return;
            }
            if (op === "rate") {
              const score = Number(value("score"));
              check(
                member &&
                  !event.tournament &&
                  event.result?.state==="confirmed" &&
                  event.entries.length === 2 &&
                  Number.isInteger(score) &&
                  score >= 1 &&
                  score <= 5,
              );
              await tx.entry.update({
                where: { meetupId_gamerId: key },
                data: { score },
              });
              return;
            }
            check(!event.result && event.ends > now, "Esta convocatoria ya terminó.");
            if(!event.tournament&&event.entries.length===2&&event.starts<=now)
              check(false,"La partida comenzó. Reportá el resultado o una incidencia en la sala.");
            check(
              !event.tournament || event.starts > now,
              "La inscripción ya cerró.",
            );
            if (op === "cancel" || op === "decline") {
              check(event.hostId === id || (event.guestId === id && !member));
              await tx.meetup.update({
                where: { id: target },
                data: { cancelled: true },
              });
            } else if (op === "leave") {
              check(member && event.hostId !== id);
              if(!event.tournament){
                await tx.meetup.update({where:{id:target},data:{roomCode:null,roomCreatorId:null,reminderAt:null}});
                await tx.entry.updateMany({where:{meetupId:target},data:{ready:false}});
              }
              if (!event.tournament)
                await tx.gameMessage.deleteMany({
                  where: { meetupId: target },
                });
              await tx.entry.delete({ where: { meetupId_gamerId: key } });
            } else {
              check(
                op === "join" &&
                  !member &&
                  !event.host.suspended &&
                  !(event.host.suspendedUntil&&event.host.suspendedUntil>now) &&
                  (!event.guestId || event.guestId === id),
              );
              check(!(await hidden(event.entries.map((e) => e.gamerId))));
              check(
                canPlay(event.platform, me.platforms),
                "Necesitás una plataforma compatible en tu perfil.",
              );
              check(
                event.entries.length < event.capacity &&
                  (!event.tournament || event.starts > now),
                "La inscripción ya cerró.",
              );
              await tx.entry.create({ data: key });
              if(!event.tournament)jobs.push(()=>notifyPlayers([event.hostId],"Aceptaron tu desafío. Entrá a la sala.","perfil",id));
              message =
                "¡Ya estás dentro! Revisá Mi perfil para ver los participantes.";
            }
          },
          { isolationLevel: "Serializable" },
        );
      }
    }
  } catch (error) {
    jobs.length=0;
    if (!id && !admin) redirect("/cuenta/login?comunidad=1");
    message =
      error instanceof Error && "code" in error && error.code === "P2034"
        ? "Otra persona acaba de ocupar el cupo o modificar la partida. Revisá la convocatoria."
        : error instanceof Invalid
          ? error.message
          : error instanceof Error && "code" in error && error.code === "P2002"
            ? "Ese apodo, ID o inscripción ya existe."
            : "No pudimos guardar el cambio. Actualizá e intentá de nuevo.";
  }
  if(jobs.length)after(async()=>{await Promise.allSettled(jobs.map(job=>job()))});
  revalidatePath("/");
  revalidatePath("/comunidad");
  redirect("/comunidad?aviso=" + encodeURIComponent(message) + "#" + tab);
}

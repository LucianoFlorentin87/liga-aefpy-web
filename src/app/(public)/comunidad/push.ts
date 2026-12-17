import "server-only";
import * as webpush from "web-push";
import { prisma } from "@/lib/db";

export function pushKey() {
  return process.env.VAPID_PRIVATE_KEY && process.env.VAPID_SUBJECT
    ? process.env.VAPID_PUBLIC_KEY || ""
    : "";
}
export async function notifyPlayers(
  ids: string[] | null,
  body: string,
  tab = "perfil",
  actor?: string,
) {
  const key = pushKey();
  if (!key) return;
  const devices = await prisma.communityDevice.findMany({
    where: {
      ...(ids ? { gamerId: { in: ids } } : {}),
      gamer: {
        suspended: false,
        AND: [
          {
            OR: [
              { suspendedUntil: null },
              { suspendedUntil: { lte: new Date() } },
            ],
          },
        ],
        ...(actor
          ? {
              id: { not: actor },
              outgoing: { none: { targetId: actor, kind: "block" } },
              incoming: { none: { authorId: actor, kind: "block" } },
            }
          : {}),
      },
    },
  });
  for (let i = 0; i < devices.length; i += 10)
    await Promise.all(
      devices.slice(i, i + 10).map(async (d) => {
        try {
          await webpush.sendNotification(
            { endpoint: d.endpoint, keys: { auth: d.auth, p256dh: d.p256dh } },
            JSON.stringify({ body, tab }),
            {
              vapidDetails: {
                subject: process.env.VAPID_SUBJECT!,
                publicKey: key,
                privateKey: process.env.VAPID_PRIVATE_KEY!,
              },
              TTL: 600,
              timeout: 6000,
            },
          );
        } catch (error) {
          if (
            error instanceof webpush.WebPushError &&
            [404, 410].includes(error.statusCode)
          )
            await prisma.communityDevice.deleteMany({
              where: { endpoint: d.endpoint },
            });
          else console.warn("No se pudo entregar un aviso de Comunidad");
        }
      }),
    );
}
export async function reminders() {
  if (!pushKey() || !(await prisma.communityDevice.count())) return;
  const now = new Date();
  const events = await prisma.meetup.findMany({
    where: {
      cancelled: false,
      reminderAt: null,
      starts: { gte: new Date(+now - 60000), lte: new Date(+now + 300000) },
    },
    select: { id: true, entries: { select: { gamerId: true } } },
  });
  for (const e of events) {
    if (e.entries.length < 2) continue;
    const lock = await prisma.meetup.updateMany({
      where: { id: e.id, reminderAt: null, cancelled: false },
      data: { reminderAt: now },
    });
    if (lock.count)
      await notifyPlayers(
        e.entries.map((a) => a.gamerId),
        "Tu partida está por comenzar.",
      );
  }
}

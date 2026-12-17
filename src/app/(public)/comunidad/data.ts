import "server-only";
import { requireActiveFan } from "@/lib/fan-auth";
import { requireActiveUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

import { platforms } from "./platforms";
export { platforms };
export async function viewer() {
  const [fan, staff] = await Promise.all([
    requireActiveFan(),
    requireActiveUser(),
  ]);
  const role = staff?.session.role;
  const id = fan
    ? "fan:" + fan.fan.id
    : role === "DELEGADO"
      ? "staff:" + staff?.user.id
      : null;
  return { id, admin: role === "SUPERADMIN" };
}
export async function audience() {
  const { id, admin } = await viewer();
  const links = id
    ? await prisma.gamerLink.findMany({
        where: { OR: [{ authorId: id }, { targetId: id, kind: "block" }] },
      })
    : [];
  const hidden = links
    .filter((l) => l.kind === "block")
    .map((l) => (l.authorId === id ? l.targetId : l.authorId));
  const visible = { suspended: false, AND:[{OR:[{suspendedUntil:null},{suspendedUntil:{lte:new Date()}}]}], platforms: { hasSome: platforms }, id: { notIn: hidden } };
  return { id, admin, visible, links };
}
export function openGames(
  now: Date,
  visible: Awaited<ReturnType<typeof audience>>["visible"],
) {
  return {
    cancelled: false,
    guestId: null,
    platform: { in: platforms },
    ends: { gt: now },
    host: visible,
    entries: { every: { gamer: visible } },
  };
}
export const when = (date: Date) =>
  date.toLocaleString("es-PY", {
    timeZone: "America/Asuncion",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

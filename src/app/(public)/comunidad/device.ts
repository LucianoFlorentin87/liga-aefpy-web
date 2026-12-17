"use server";
import { prisma } from "@/lib/db";
import { viewer } from "./data";
import { pushKey } from "./push";

export async function device(
  endpoint: string,
  keys?: { auth: string; p256dh: string },
) {
  const { id } = await viewer();
  if (!id || typeof endpoint !== "string" || endpoint.length > 1900)
    return false;
  if (!keys) {
    await prisma.communityDevice.deleteMany({
      where: { gamerId: id, endpoint },
    });
    return true;
  }
  if (!URL.canParse(endpoint)) return false;
  const url = new URL(endpoint);
  if (url.href !== endpoint || url.hash) return false;
  if (
    !pushKey() ||
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)$/.test(
      url.hostname,
    ) ||
    !/^[\w-]{22}$/.test(keys.auth) ||
    !/^[\w-]{87}$/.test(keys.p256dh)
  )
    return false;
  const g = await prisma.gamer.findUnique({ where: { id } });
  if (!g || g.suspended || (g.suspendedUntil && g.suspendedUntil > new Date()))
    return false;
  const data = { gamerId: id, p256dh: keys.p256dh, auth: keys.auth };
  await prisma.communityDevice.upsert({
    where: { endpoint },
    create: { endpoint, ...data },
    update: data,
  });
  return true;
}

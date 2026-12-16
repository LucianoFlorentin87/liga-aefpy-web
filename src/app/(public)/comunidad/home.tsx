import { supportedDevices } from "./platforms";
import { CommunityBanner } from "./CommunityBanner";
import { prisma } from "@/lib/db";
import { audience, openGames, when } from "./data";
import "./banner.css";

export async function CommunityHome() {
  const { visible } = await audience();
  const now = new Date();
  const [players, events] = await Promise.all([
    prisma.gamer.findMany({
      where: { ...visible, availableUntil: { gt: now } },
      orderBy: { updatedAt: "desc" },
      take: 3,
      select: { alias: true, platforms: true, photo: true },
    }),
    prisma.meetup.findMany({
      where: {
        ...openGames(now, visible),
        OR: [{ tournament: false }, { starts: { gt: now } }],
      },
      orderBy: { starts: "asc" },
      select: {
        _count: { select: { entries: true } },
        title: true,
        capacity: true,
        tournament: true,
        platform: true,
        starts: true,
      },
    }),
  ]);
  const available = events.filter((e) => e._count.entries < e.capacity);
  const listings = (cup: boolean) =>
    available
      .filter((e) => e.tournament === cup)
      .slice(0, 3)
      .map((e) => ({ title: e.title, platform: e.platform, date: when(e.starts), joined: e._count.entries, capacity: e.capacity }));

  return (
    <CommunityBanner
      players={players.map(player => ({ ...player, platforms: supportedDevices(player.platforms) }))}
      matches={listings(false)}
      cups={listings(true)}
    />
  );
}

import "server-only";
import { prisma } from "@/lib/db";
import { platforms } from "./platforms";
import { stats, type Game } from "./stats";
export async function competition(hidden: string[]) {
  const [results, people] = await Promise.all([
    prisma.communityResult.findMany({
      where: {
        state: "confirmed",
        meetup: {
          cancelled: false,
          tournament: false,
          platform: { in: platforms },
        },
      },
      select: {
        home: true,
        away: true,
        awayId: true,
        offender: true,
        meetup: { select: { hostId: true, starts: true } },
      },
    }),
    prisma.gamer.findMany({
      where: {
        id: { notIn: hidden },
        suspended: false,
        platforms: { hasSome: platforms },
        OR: [{ suspendedUntil: null }, { suspendedUntil: { lte: new Date() } }],
      },
      select: { id: true, alias: true, photo: true, platforms: true },
    }),
  ]);
  const games = new Map<string, Game[]>();
  for (const r of results) {
    const game = {
      homeId: r.meetup.hostId,
      awayId: r.awayId,
      home: r.home,
      away: r.away,
      offender: r.offender,
      date: +r.meetup.starts,
    };
    for (const id of [game.homeId, game.awayId]) {
      if (!games.has(id)) games.set(id, []);
      games.get(id)!.push(game);
    }
  }
  const aliases = new Map(people.map((p) => [p.id, p.alias]));
  return {
    people,
    games,
    aliases,
    record: (id: string) => stats(id, games.get(id) ?? []),
  };
}

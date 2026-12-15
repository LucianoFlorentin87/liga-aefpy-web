import Link from "next/link";
import { prisma } from "@/lib/db";
import { audience, openGames, when } from "./data";
export async function CommunityHome() {
  const { visible } = await audience();
  const now = new Date();
  const [players, events] = await Promise.all([
    prisma.gamer.findMany({
      where: { ...visible, availableUntil: { gt: now } },
      orderBy: { updatedAt: "desc" },
      take: 3,
      select: { alias: true, platforms: true },
    }),
    prisma.meetup.findMany({
      where: {
        ...openGames(now, visible),
        tournament: false,
        entries: { every: { gamer: visible } },
      },
      orderBy: { starts: "asc" },
      select: {
        _count: { select: { entries: true } },
        title: true,
        platform: true,
        starts: true,
      },
    }),
  ]);
  return (
    <section className="container-page arena-section">
      <div className="arena-section-heading">
        <div>
          <p className="arena-overline">Comunidad</p>
          <h2>¿Jugamos?</h2>
        </div>
        <Link className="arena-section-link" href="/comunidad">
          Explorar comunidad
        </Link>
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {[
          [
            "Jugadores disponibles",
            players.map((g) => g.alias + " · " + g.platforms.join(", ")),
          ],
          [
            "Amistosos abiertos",
            events
              .filter((e) => e._count.entries < 2)
              .slice(0, 3)
              .map(
                (e) => e.title + " · " + e.platform + " · " + when(e.starts),
              ),
          ],
        ].map(([title, items], i) => (
          <Link
            key={i}
            className="rounded-xl bg-[#1212bc] p-6 text-white"
            href={i ? "/comunidad#amistosos" : "/comunidad#jugadores"}
          >
            <strong className="text-[#ffff00]">{title} ↗</strong>
            {(items as string[]).length ? (
              (items as string[]).map((line, index) => (
                <p className="mt-2 break-words" key={index}>
                  {line}
                </p>
              ))
            ) : (
              <p className="mt-2">
                {i
                  ? "Publicá un amistoso y encontrá rival."
                  : "Creá tu perfil y compartí tu plataforma."}
              </p>
            )}
          </Link>
        ))}
      </div>
    </section>
  );
}

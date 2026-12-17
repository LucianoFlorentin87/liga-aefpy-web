import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { moderate } from "@/app/(public)/comunidad/results";
import { when } from "@/app/(public)/comunidad/data";
import "./moderation.css";

export default async function CommunityAdmin() {
  const staff = await requireActiveUser();
  if (staff?.session.role !== "SUPERADMIN") notFound();
  const [cases, players, confirmed, reports] = await Promise.all([
    prisma.communityResult.findMany({
      where: { state: "disputed" },
      include: {
        meetup: { select: { title: true, hostId: true, starts: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.gamer.findMany({
      orderBy: { alias: "asc" },
      select: { id: true, alias: true, suspendedUntil: true, suspended: true },
    }),
    prisma.communityResult.count({ where: { state: "confirmed" } }),
    prisma.communityResult.findMany({
      where: { moderator: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        meetupId: true,
        incident: true,
        decision: true,
        offender: true,
        state: true,
        meetup: { select: { title: true } },
      },
    }),
  ]);
  const names = new Map(players.map((p) => [p.id, p.alias]));
  return (
    <main className="moderation">
      <strong>Liga AEFPY / Juego limpio</strong>
      <h1>Comunidad</h1>
      <div className="admin-totals">
        <b>{cases.length} en revisión</b>
        <b>{confirmed} confirmados</b>
        <b>{players.length} perfiles</b>
      </div>
      <h2>Resultados e incidencias</h2>
      {!cases.length && <p>No hay casos pendientes.</p>}
      {cases.map((r) => (
        <article key={r.meetupId}>
          <strong>
            {r.incident} · {when(r.meetup.starts)}
          </strong>
          <h3>{r.meetup.title}</h3>
          <p>
            Reportó {names.get(r.reporter)}{" "}
            {r.offender && " · Jugador señalado: " + names.get(r.offender)}
          </p>
          {r.evidence && (
            <details>
              <summary>Ver captura</summary>
              <Image
                alt="Captura aportada"
                src={r.evidence}
                width={680}
                height={400}
                unoptimized
              />
            </details>
          )}
          <form action={moderate}>
            <input type="hidden" name="target" value={r.meetupId} />
            <label>
              {names.get(r.meetup.hostId)}
              <input
                type="number"
                min={0}
                max={99}
                required
                name="home"
                defaultValue={r.home}
              />
            </label>
            <label>
              {names.get(r.awayId)}
              <input
                type="number"
                min={0}
                max={99}
                required
                name="away"
                defaultValue={r.away}
              />
            </label>
            <label>
              Motivo de la decisión
              <input
                required
                name="note"
                maxLength={240}
                placeholder="Visible para ambos jugadores"
              />
            </label>
            <button name="op" value="resolve">
              Validar marcador
            </button>
            {r.offender && (
              <button name="op" value="penalty">
                Sancionar · 0–3 y −1 punto
              </button>
            )}
            <button name="op" value="void">
              Anular partido
            </button>
          </form>
        </article>
      ))}
      <h2>Suspensiones temporales</h2>
      <p>
        Se aplican únicamente al perfil gamer.{" "}
        <Link href="/comunidad#perfil">Ver reportes de jugadores</Link>
      </p>
      {players.map((p) => (
        <form key={p.id} className="suspension" action={moderate}>
          <input type="hidden" name="target" value={p.id} />
          <b>{p.alias}</b>
          <span>
            {p.suspended
              ? "Suspendido"
              : p.suspendedUntil && p.suspendedUntil > new Date()
                ? "Hasta " + when(p.suspendedUntil)
                : "Activo"}
          </span>
          <select
            required
            aria-label={"Suspensión de " + p.alias}
            name="days"
            defaultValue=""
          >
            <option value="" disabled>
              Duración
            </option>
            {[1, 3, 7, 30].map((d) => (
              <option key={d} value={d}>
                {d} {d === 1 ? "día" : "días"}
              </option>
            ))}
            <option value="0">Levantar temporal</option>
          </select>
          <button name="op" value="suspendDays">
            Aplicar
          </button>
        </form>
      ))}
      <h2>Últimas decisiones</h2>
      {reports.map((r) => (
        <p key={r.meetupId}>
          {r.meetup.title} ·{" "}
          {r.state === "void"
            ? "Anulado"
            : r.offender
              ? "Sanción a " + names.get(r.offender)
              : "Validado"}{" "}
          · {r.decision}
        </p>
      ))}
    </main>
  );
}

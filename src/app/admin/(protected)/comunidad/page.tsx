import { Decision } from "./Decision";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireActiveUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { moderate } from "@/app/(public)/comunidad/results";
import { when } from "@/app/(public)/comunidad/data";
import "./moderation.css";

export default async function CommunityAdmin({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; estado?: string }>;
}) {
  const { q = "", estado = "" } = await searchParams;
  const now = new Date();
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
      select: {
        id: true,
        alias: true,
        photo: true,
        platforms: true,
        suspendedUntil: true,
        suspended: true,
      },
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
  const sanctions = await prisma.activityLog.findMany({
    where: { message: { startsWith: "Comunidad · " } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  const names = new Map(players.map((p) => [p.id, p.alias]));
  return (
    <div className="moderation">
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
            <Decision op="resolve">Validar marcador</Decision>
            {r.offender && (
              <Decision op="penalty">Sancionar · 0–3 y −1 punto</Decision>
            )}
            <Decision op="void">Anular partido</Decision>
          </form>
        </article>
      ))}
      <h2>Suspensiones temporales</h2>
      <p>
        Se aplican únicamente al perfil gamer.{" "}
        <Link href="/comunidad#perfil">Ver reportes de jugadores</Link>
      </p>
      <form className="panel-tools">
        <input
          type="search"
          name="q"
          aria-label="Buscar jugador"
          placeholder="Buscar por apodo"
          defaultValue={q}
        />
        <select name="estado" aria-label="Estado" defaultValue={estado}>
          <option value="">Todos los estados</option>
          <option value="activo">Activos</option>
          <option value="suspendido">Suspendidos</option>
        </select>
        <button>Filtrar</button>
        <Link href="/admin/comunidad">Limpiar</Link>
      </form>
      <div className="mod-grid">
        {players
          .filter(
            (p) =>
              p.alias.toLowerCase().includes(q.toLowerCase()) &&
              (!estado ||
                estado ===
                  (p.suspended || (p.suspendedUntil && p.suspendedUntil > now)
                    ? "suspendido"
                    : "activo")),
          )
          .map((p) => (
            <form
              key={p.id}
              className="suspension"
              data-alias={p.alias}
              action={moderate}
            >
              <input type="hidden" name="target" value={p.id} />
              <b>
                <i
                  style={
                    p.photo ? { backgroundImage: "url(" + p.photo + ")" } : {}
                  }
                >
                  {!p.photo && p.alias.slice(0, 2)}
                </i>
                {p.alias}
                <small>{p.platforms.join(" · ")}</small>
              </b>
              <span
                data-block={
                  !!(
                    p.suspended ||
                    (p.suspendedUntil && p.suspendedUntil > now)
                  )
                }
              >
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
              <Decision op="suspendDays">Aplicar</Decision>
            </form>
          ))}
      </div>
      <h2>Historial de sanciones</h2>
      {!sanctions.length && <p>Sin suspensiones registradas.</p>}
      {sanctions.map((s) => (
        <p key={s.id} className="decision">
          {when(s.createdAt)} · {s.message}
        </p>
      ))}
      <h2>Últimas decisiones</h2>
      {!reports.length && <p>No se resolvieron casos todavía.</p>}
      {reports.map((r) => (
        <p className="decision" key={r.meetupId}>
          {r.meetup.title} ·{" "}
          {r.state === "void"
            ? "Anulado"
            : r.offender
              ? "Sanción a " + names.get(r.offender)
              : "Validado"}{" "}
          · {r.decision}
        </p>
      ))}
    </div>
  );
}

import { canPlay, supportedDevices, poolLabel } from "./platforms";
import Image from "next/image";
import Link from "next/link";
import {
  FaGamepad,
  FaArrowRight,
  FaPlaystation,
  FaXbox,
  FaDesktop,
  FaFutbol,
  FaUserPlus,
  FaMagnifyingGlass,
  FaLayerGroup,
  FaTrophy,
  FaClock,
  FaLocationDot,
  FaStar,
  FaUserGroup,
} from "react-icons/fa6";
import { prisma } from "@/lib/db";
import { audience, openGames, platforms } from "./data";
import { Gate, Login, Profile, Publish, Task } from "./forms";
import { Copy, Popup, Refresh } from "./controls";
import { notices } from "./notices";
import { change } from "./actions";
import "./community.css";
import { Hub, Chat } from "./Hub";
import { Cup } from "./Cup";
import "./social.css";
import {Dashboard,Ranking,Level} from "./Ranking";
import {level} from "./stats";
import {competition} from "./standings";
import {Score} from "./Score";
import {PushToggle} from "./PushToggle";
import {pushKey} from "./push";
import "./competition.css";
import { when } from "./data";
import { EventSummary } from "./EventSummary";

const platformIcons = {
  PlayStation: FaPlaystation,
  Xbox: FaXbox,
  PC: FaDesktop,
};
function Device({ name }: { name: string }) {
  const Icon = platformIcons[name as keyof typeof platformIcons] ?? FaGamepad;
  return <Icon aria-hidden="true" />;
}

export const metadata = { title: "Comunidad de eFootball" };
export default async function Community({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const q = Object.fromEntries(
    Object.entries(raw).filter(
      (pair): pair is [string, string] => typeof pair[1] === "string",
    ),
  );
  if (!platforms.includes(q.platform)) delete q.platform;
  if (!/^(?:[0-9]|10)$/.test(q.division)) delete q.division;
  const { id, admin, visible, links } = await audience();
  const now = new Date();
  const favorites = links
    .filter((l) => l.kind === "favorite")
    .map((l) => l.targetId);
  const blocked = links
    .filter((l) => l.kind === "block" && l.authorId === id)
    .map((l) => l.targetId);
  const page = Math.max(1, Math.min(10000, Number.parseInt(q.p ?? "1") || 1));
  const publicWhere = openGames(now, visible);
  const historyPage=Math.max(1,Math.min(14,Number.parseInt(q.hist??"1",10)||1));
  const withPeople = {
    result:{select:{state:true,home:true,away:true,reporter:true,incident:true,decision:true}},
    host: { select: { alias: true } },
    entries: {
      include: {
        gamer: {
          select: { alias: true, gameId: true, photo: true, platforms: true },
        },
      },
    },
  };
  const [profile, players, events, mine, blocks, reports, available] =
    await Promise.all([
      id ? prisma.gamer.findUnique({ where: { id } }) : null,
      prisma.gamer.findMany({
        where: {
          ...visible,
          id: { ...visible.id, in: q.fav ? favorites : undefined },
          platforms: q.platform ? { has: q.platform } : visible.platforms,
          division: q.division ? Number(q.division) || 0 : undefined,
          availableUntil: q.online ? { gt: now } : undefined,
          alias: {
            contains: String(q.search ?? "").slice(0, 24),
            mode: "insensitive",
          },
        },
        orderBy: [
          { availableUntil: { sort: "desc", nulls: "last" } },
          { alias: "asc" },
        ],
        take: 7,
        skip: 6 * (page - 1),
      }),
      prisma.meetup.findMany({
        where: publicWhere,
        include: withPeople,
        orderBy: { starts: "asc" },
      }),
      id
        ? prisma.meetup.findMany({
            where: {
              cancelled: false,
              platform: { in: platforms },
              host: visible,
              entries: { every: { gamer: visible } },
              OR: [{ guestId: null }, { guest: { is: visible } }],
              AND: [
                {
                  OR: [
                    { entries: { some: { gamerId: id } } },
                    { guestId: id, ends: { gt: now } },
                  ],
                },
              ],
            },
            include: withPeople,
            orderBy: { ends: "desc" },
            take: 80,
          })
        : [],
      prisma.gamer.findMany({
        where: { id: { in: blocked } },
        select: { alias: true, id: true },
      }),
      admin
        ? prisma.gamerLink.findMany({
            where: { kind: "report" },
            include: { target: { select: { alias: true, suspended: true } } },
          })
        : [],
      prisma.gamer.count({
        where: { ...visible, availableUntil: { gt: now } },
      }),
    ]);
  const me =
    profile && !profile.suspended && !(profile.suspendedUntil && profile.suspendedUntil>now) && supportedDevices(profile.platforms).length
      ? profile
      : null;
  const data=await competition(visible.id.notIn);
  const proofs=id?await prisma.communityResult.findMany({where:{state:"pending",reporter:{not:id},meetupId:{in:mine.map(e=>e.id)},meetup:{entries:{some:{gamerId:id}}}},select:{meetupId:true,evidence:true}}):[];
  const ratings = await prisma.entry.findMany({
    where: {
      score: { not: null },
      meetup: {
        cancelled: false,
        platform: { in: platforms },
        tournament: false,
        result:{state:"confirmed"},
        entries: { some: { gamerId: { in: players.map((p) => p.id) } } },
      },
    },
    select: {
      score: true,
      gamerId: true,
      meetup: { select: { entries: { select: { gamerId: true } } } },
    },
  });
  const next = (n: number) => {
    const s = new URLSearchParams(q as Record<string, string>);
    s.set("p", String(n));
    s.delete("aviso");
    return "/comunidad?" + s + "#jugadores";
  };
  function eventCard(e: (typeof events)[number], personal = false) {
    const member = e.entries.some((a) => a.gamerId === id),
      owner = e.hostId === id,
      ended = e.ends <= now || !!e.champion;
    const free = e.capacity - e.entries.length;
    const tab = personal ? "perfil" : e.tournament ? "torneos" : "amistosos";
    const rival = e.entries.find((a) => a.gamerId !== id);
    const score=!e.tournament && member && id && me && rival && e.starts<=now ?
      <Score match={e.id} viewer={id} home={e.host.alias} away={owner?rival.gamer.alias:me.alias}
        result={e.result?{...e.result,evidence:proofs.find(p=>p.meetupId===e.id)?.evidence??null}:null}
        canReport={ended||+now-+e.starts>=900000}/> : null;
    return (
      <article className="co-event" key={e.id}>
        <EventSummary event={e} viewer={id} now={now} />
        {e.tournament && <Cup cup={e} viewer={id} now={now} tab={tab} />}
        {!ended && !e.tournament && member && me && rival && (
          <Chat match={e.id} rival={rival.gamer.alias} alias={me.alias} start={+e.starts} now={+now}>{score}</Chat>
        )}
        {score}
        <div className="co-row">
          {ended || score ? (
            !e.tournament && rival && member && e.result?.state==="confirmed" ? (
              <form action={change}>
                <input type="hidden" name="target" value={e.id} />
                <input type="hidden" name="tab" value="perfil" />
                <label>
                  Juego limpio de {rival.gamer.alias}{" "}
                  <select
                    name="score"
                    defaultValue={
                      e.entries.find((a) => a.gamerId === id)?.score ?? 5
                    }
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} ★
                      </option>
                    ))}
                  </select>
                </label>{" "}
                <button className="co-mini" name="op" value="rate">
                  Calificar
                </button>
              </form>
            ) : null
          ) : e.tournament && e.starts <= now ? (
            <small>
              {e.champion ? "Torneo definido" : "Inscripción cerrada"}
            </small>
          ) : member ? (
            <Task
              tab={tab}
              target={e.id}
              op={owner ? "cancel" : "leave"}
              label={owner ? "Cancelar convocatoria" : "Retirarme"}
            />
          ) : !free ? (
            "Completo"
          ) : !me ? (
            <Gate id={id} />
          ) : (
            <>
              {canPlay(e.platform, me.platforms) ? (
                <Task
                  tab={tab}
                  target={e.id}
                  op="join"
                  label={e.tournament ? "Inscribirme ↗" : "Quiero jugar ↗"}
                />
              ) : (
                <small>
                  Requiere una plataforma compatible · {poolLabel(e.platform)}
                </small>
              )}
              {e.guestId && (
                <Task tab={tab} target={e.id} op="decline" label="Rechazar" />
              )}
            </>
          )}
        </div>
      </article>
    );
  }
  const matches = events.filter(
    (e) =>
      !e.tournament &&
      (e.entries.length < 2 || e.entries.some((a) => a.gamerId === id)),
  );
  const cups = events.filter((e) => e.tournament);
  const activeCups = cups.filter((e) => !e.champion).length;
  const openCount = matches.filter((e) => e.entries.length < e.capacity).length;
  const filtered = !!(
    q.search ||
    q.platform ||
    q.division ||
    q.online ||
    q.fav ||
    page > 1
  );
  const profileLink = id ? "#perfil" : "/cuenta/registro?comunidad=1";
  const alerts: {
    key: string;
    title: string;
    detail: string;
    unread: boolean;
  }[] = [];
  for (const e of mine) {
    const add = (type: string, title: string) => {
      const key = e.id + ":" + type;
      alerts.push({
        key,
        title,
        detail: e.title + " · " + when(e.starts),
        unread: !profile?.seenAlerts.includes(key),
      });
    };
    const member = e.entries.some((a) => a.gamerId === id);
    if(member && e.result?.state==="pending"&&e.result.reporter!==id)add("pending","Hay un resultado para confirmar");
    if(e.ends<=now)continue;
    if (!member && e.guestId === id) {
      add("invite", e.host.alias + " te desafió");
      continue;
    }
    if (!member) continue;
    if (e.hostId === id && !e.tournament && e.entries.length === 2) {
      const rival = e.entries.find((a) => a.gamerId !== id);
      if (rival)
        add(
          "accepted" + Number(rival.joinedAt),
          rival.gamer.alias + " aceptó el desafío",
        );
    }
    if (e.tournament && !e.champion && e.capacity === e.entries.length)
      add("full", "Torneo completo");
    if (+e.starts > +now && +e.starts - +now <= 900000)
      add("soon", "Empieza en menos de 15 minutos");
    const winner = e.entries.find((a) => a.gamerId === e.champion);
    if (winner) add("winner", "Campeón: " + winner.gamer.alias);
  }
  const ids = players.slice(0, 6).map((p) => p.id);
  const history = await prisma.meetup.findMany({
    where: {
      cancelled: false,
      guestId: null,
      platform: { in: platforms },
      host: visible,
      OR: [{ ends: { lte: now } }, { champion: { not: null } }],
      entries: { some: { gamerId: { in: ids } }, every: { gamer: visible } },
    },
    select: {
      title: true,
      starts: true,
      champion: true,
      tournament: true,
      entries: { select: { gamerId: true } },
    },
    orderBy: { starts: "desc" },
  });
  const hosts = await prisma.meetup.groupBy({
    by: ["hostId"],
    where: { cancelled: false, tournament: true, hostId: { in: ids } },
    _count: true,
  });
  return (
    <div className="co">
      <Refresh
        key={q.aviso}
        notice={notices.includes(q.aviso) ? q.aviso : undefined}
      />
      <section className="co-hero">
        <div className="co-wrap">
          <div className="co-lead">
            <strong>Liga AEFPY &nbsp; / &nbsp; eFootball</strong>
            <h1>
              Comunidad<span>.</span>
            </h1>
            <p>
              {me
                ? "Con «Jugá ahora» invitás a un rival disponible. Priorizamos tu división. Si acepta, coordinan por chat."
                : "Encontrá rivales y organizá torneos con juego cruzado entre PlayStation, Xbox y PC."}
            </p>
            <div className="co-entry">
              {me ? (
                <form action={change}>
                  <input type="hidden" name="tab" value="perfil" />
                  <button
                    className="co-btn"
                    name="op"
                    value="quick"
                    title="Enviar una invitación rápida a un rival disponible"
                  >
                    <FaGamepad /> Jugá ahora
                  </button>
                </form>
              ) : (
                <a className="co-btn" href={profileLink}>
                  Crear mi perfil <FaArrowRight aria-hidden="true" />
                </a>
              )}
              <a href="#jugadores">Buscar jugadores ↓</a>
            </div>
          </div>
          <div className="co-art" aria-hidden="true">
            <FaGamepad />
          </div>
          <nav aria-label="Actividad de la comunidad">
            {[
              {
                href: "#jugadores",
                icon: FaUserGroup,
                count: available,
                label:
                  available === 1
                    ? "Jugador disponible"
                    : "Jugadores disponibles",
              },
              {
                href: "#amistosos",
                icon: FaFutbol,
                count: openCount,
                label:
                  openCount === 1 ? "Amistoso abierto" : "Amistosos abiertos",
              },
              {
                href: "#torneos",
                icon: FaTrophy,
                count: activeCups,
                label: activeCups === 1 ? "Torneo activo" : "Torneos activos",
              },
            ].map(({ href, icon: Icon, count, label }) => (
              <a href={href} key={href}>
                <Icon aria-hidden="true" />
                <b>{count}</b>
                <span>{label}</span>
                <FaArrowRight aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
      </section>
      <Hub signed={!!me} alerts={alerts} />
      <Ranking data={data} period={q.period} device={q.device} now={now} id={id}/>
      <section id="jugadores">
        <div className="co-wrap">
          <div className="co-head">
            <div>
              <strong className="co-online">Directorio de la liga</strong>
              <h2>Buscá jugadores.</h2>
            </div>
            <a className="co-btn" href="#perfil">
              {me ? "Mi perfil gamer" : "＋ Sumate a la comunidad"}
            </a>
          </div>
          <form className="co-filter" action="/comunidad#jugadores">
            <fieldset>
              <legend className="sr-only">Plataforma</legend>
              {["", ...platforms].map((p) => (
                <label key={p}>
                  <input
                    type="radio"
                    className="sr-only"
                    name="platform"
                    value={p}
                    defaultChecked={(q.platform ?? "") === p}
                  />
                  {p ? (
                    <Device name={p} />
                  ) : (
                    <FaLayerGroup aria-hidden="true" />
                  )}
                  {p || "Todas"}
                </label>
              ))}
            </fieldset>
            <input
              name="search"
              aria-label="Apodo"
              maxLength={24}
              defaultValue={q.search}
              placeholder="Buscar por apodo"
            />
            <select
              name="division"
              aria-label="División"
              defaultValue={q.division}
            >
              <option value="">Todas las divisiones</option>
              {Array.from({ length: 11 }, (_, n) => (
                <option value={n} key={n}>
                  {n ? "División " + n : "Sin división"}
                </option>
              ))}
            </select>
            <label>
              <input
                type="checkbox"
                name="online"
                defaultChecked={!!q.online}
              />{" "}
              Disponibles
            </label>
            {me && (
              <label>
                <input type="checkbox" name="fav" defaultChecked={!!q.fav} />{" "}
                Favoritos
              </label>
            )}
            <button className="co-btn">
              <FaMagnifyingGlass aria-hidden="true" /> Filtrar
            </button>
            <Link href="/comunidad#jugadores">Limpiar</Link>
          </form>
          <div className="co-grid">
            {players.slice(0, 6).map((g) => {
              const fav = favorites.includes(g.id),
                online = g.availableUntil && g.availableUntil > now;
              const scores = ratings.filter(
                (r) =>
                  r.gamerId !== g.id &&
                  r.meetup.entries.some((a) => a.gamerId === g.id),
              );
              const recent = history.filter(
                (h) =>
                  h.entries.length > 1 &&
                  h.entries.some((a) => a.gamerId === g.id),
              );
              const record=data.record(g.id);
              const played = record.played;
              const rating = scores.length
                ? scores.reduce((s, r) => s + Number(r.score), 0) /
                  scores.length
                : 0;
              const awards = [
                played >= 1 && "Debutante",
                played >= 10 && "Jugador activo",
                played >= 50 && "Veterano",
                rating >= 4.5 && scores.length >= 3 && "Juego limpio",
                recent.some((h) => h.champion === g.id) && "Campeón",
                (hosts.find((h) => h.hostId === g.id)?._count ?? 0) >= 5 &&
                  "Organizador",
              ].filter(Boolean);
              const present =
                g.id === id || (!!g.lastSeen && +now - +g.lastSeen < 120000);
              return (
                <article className="co-player" key={g.id}>
                  <div className="co-row">
                    <small
                      className={online ? "live" : present ? "present" : ""}
                    >
                      ●{" "}
                      {online
                        ? "Disponible"
                        : present
                          ? "En línea"
                          : "Desconectado"}
                    </small>
                    <small>
                      {g.division ? "DIV. " + g.division : "Sin división"}
                    </small>
                  </div>
                  {!present && !online && g.lastSeen && (
                    <small>Última conexión · {when(g.lastSeen)}</small>
                  )}
                  <div className={"co-person grade"+level(record.xp).tier}>
                    {g.photo ? (
                      <Image
                        unoptimized
                        width={64}
                        height={64}
                        src={g.photo}
                        alt=""
                      />
                    ) : (
                      <b>
                        {Array.from(g.alias).slice(0, 2).join("").toUpperCase()}
                      </b>
                    )}
                    <div>
                      <Popup
                        small
                        label={g.alias + " ↗"}
                        title={"Perfil de " + g.alias}
                        customHeader
                      >
                        <div className="gamer-sheet">
                          <div className="identity" style={g.banner?{backgroundImage:"linear-gradient(#00006455,#000064ea),url("+g.banner+")",backgroundSize:"cover"}:undefined}>
                            {g.photo ? (
                              <Image
                                unoptimized
                                src={g.photo}
                                width={70}
                                height={70}
                                alt=""
                              />
                            ) : (
                              <b>{g.alias.slice(0, 2).toUpperCase()}</b>
                            )}
                            <h3>{g.alias}</h3>
                            <span>
                              {supportedDevices(g.platforms).join(" · ")} ·{" "}
                              {g.division
                                ? "Div. " + g.division
                                : "Sin división"}
                            </span>
                          </div>
                          <div className="gamer-stats">
                            <b>{played} amistosos</b>
                            <b>
                              ★{" "}
                              {rating ? rating.toFixed(1) + "/5" : "Sin votos"}
                            </b>
                          </div>
                          <Level xp={record.xp}/>
                          <p>{g.bio}</p>
                          <p>{[g.favoriteTeam,g.formation,g.playStyle].filter(Boolean).join(" · ")}</p>
                          {recent.some(h=>h.champion===g.id)&&<p>🏆 {recent.filter(h=>h.champion===g.id).map(h=>h.title).join(" · ")}</p>}
                          <p>
                            {[g.city, g.country, g.hours]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          <h4>Insignias</h4>
                          <div className="awards">
                            {awards.length
                              ? awards.map((a) => <b key={String(a)}>★ {a}</b>)
                              : "Sin insignias todavía"}
                          </div>
                          <h4>Historial público</h4>
                          {recent.length ? (
                            recent.slice(0, 5).map((h, i) => (
                              <p key={i}>
                                {h.title} · {when(h.starts)}
                              </p>
                            ))
                          ) : (
                            <p>Sin encuentros finalizados.</p>
                          )}
                          {g.id !== id && <Publish me={me} id={id} guest={g} />}
                        </div>
                      </Popup>
                      <span className="co-devices">
                        {supportedDevices(g.platforms).map((p) => (
                          <span key={p}>
                            <Device name={p} /> {p}
                          </span>
                        ))}
                      </span>
                    </div>
                  </div>
                  <Level xp={record.xp}/>
                  <p>
                    <FaLocationDot />{" "}
                    {[g.city, g.country].filter(Boolean).join(", ")}
                  </p>
                  <p>
                    <FaClock /> {g.hours}
                  </p>
                  <p>
                    <FaStar />{" "}
                    {scores.length
                      ? (
                          scores.reduce((sum, r) => sum + Number(r.score), 0) /
                          scores.length
                        ).toFixed(1) +
                        " / 5 · " +
                        scores.length +
                        " votos"
                      : "Sin calificaciones"}
                  </p>
                  {id ? (
                    <Copy code={g.gameId} />
                  ) : (
                    <Link href="/cuenta/login?comunidad=1">
                      Ingresá para ver el ID ↗
                    </Link>
                  )}
                  <div className="co-row">
                    {g.id === id ? (
                      <a href="#perfil">Editar mi perfil ↗</a>
                    ) : (
                      <>
                        <Publish me={me} id={id} guest={g} />
                        {me && (
                          <>
                            <Task
                              target={g.id}
                              tab="jugadores"
                              op={fav ? "remove" : "favorite"}
                              label={fav ? "★ Favorito" : "☆ Favorito"}
                            />
                            <Popup small label="Más" title={g.alias}>
                              <form className="co-fields" action={change}>
                                <input
                                  type="hidden"
                                  name="target"
                                  value={g.id}
                                />
                                <label>
                                  Motivo del reporte
                                  <textarea
                                    required
                                    minLength={4}
                                    maxLength={300}
                                    name="reason"
                                  />
                                </label>
                                <button
                                  className="co-btn"
                                  name="op"
                                  value="report"
                                >
                                  Reportar
                                </button>
                              </form>
                              <Task
                                target={g.id}
                                op="block"
                                tab="jugadores"
                                label="Bloquear jugador"
                              />
                            </Popup>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          {!players.length && (
            <div className="co-empty">
              {filtered ? (
                <FaMagnifyingGlass aria-hidden="true" />
              ) : (
                <FaUserPlus aria-hidden="true" />
              )}
              <div>
                <h3>
                  {filtered
                    ? "Sin coincidencias"
                    : "Sé el primero en la cancha."}
                </h3>
                <p>
                  {filtered
                    ? "Probá con otro apodo o ampliá la búsqueda."
                    : "Compartí tu ID de eFootball, tu plataforma y tus horarios para recibir invitaciones."}
                </p>
              </div>
              {filtered ? (
                <Link className="co-btn" href="/comunidad#jugadores">
                  Ver todos
                </Link>
              ) : (
                <a className="co-btn" href={profileLink}>
                  Crear mi perfil ↗
                </a>
              )}
            </div>
          )}
          <div className="co-row">
            {page > 1 && <Link href={next(page - 1)}>← Anterior</Link>}
            {players.length > 6 && (
              <Link href={next(page + 1)}>Más jugadores →</Link>
            )}
          </div>
        </div>
      </section>
      {[false, true].map((cup) => {
        const list = cup ? cups : matches;
        return (
          <section id={cup ? "torneos" : "amistosos"} key={String(cup)}>
            <div className="co-wrap">
              <div className="co-head">
                <div>
                  <strong>
                    {cup ? <FaTrophy /> : <FaGamepad />}{" "}
                    {cup ? "Fuera de la liga oficial" : "Hora de Paraguay"}
                  </strong>
                  <h2>
                    {cup ? "Torneos de la comunidad." : "Buscá amistosos."}
                  </h2>
                </div>
                {!!list.length && <Publish me={me} id={id} cup={cup} />}
              </div>
              <div className="co-grid">{list.map((e) => eventCard(e))}</div>
              {!list.length && (
                <div className="co-empty">
                  {cup ? (
                    <FaTrophy aria-hidden="true" />
                  ) : (
                    <FaFutbol aria-hidden="true" />
                  )}
                  <div>
                    <h3>
                      {cup
                        ? "Organizá la primera copa."
                        : "¿Quién se prende a un duelo?"}
                    </h3>
                    <p>
                      {cup
                        ? "Definí las reglas, elegí la fecha y abrí hasta 64 cupos."
                        : "Todavía no hay amistosos abiertos. Proponé un horario y un modo de juego."}
                    </p>
                  </div>
                  {me ? (
                    <Publish me={me} id={id} cup={cup} />
                  ) : (
                    <a
                      className="co-btn"
                      href={id ? "#perfil" : "/cuenta/login?comunidad=1"}
                    >
                      {cup ? "Crear torneo" : "Publicar amistoso"} ↗
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      })}
      <section id="perfil">
        <div className="co-wrap">
          <strong>
            <FaGamepad aria-hidden="true" /> Tu cuenta
          </strong>
          <h2>Mi perfil gamer.</h2>
          {admin&&<Link className="co-btn" href="/admin/comunidad">Administrar Comunidad</Link>}
          {!id && (
            <p>
              Ingresá con tu cuenta de hincha para gestionar invitaciones,
              favoritos y partidas.
            </p>
          )}
          {admin && (
            <details>
              <summary>Moderación · {reports.length} reportes</summary>
              {reports.map((r) => (
                <div key={r.authorId + r.targetId}>
                  <p>
                    {r.target.alias} · {r.reason}
                  </p>
                  <Task
                    target={r.targetId}
                    tab="perfil"
                    op={r.target.suspended ? "restore" : "suspend"}
                    label={r.target.suspended ? "Reactivar" : "Suspender"}
                  />
                  {!r.target.suspended && (
                    <form action={change}>
                      <input type="hidden" name="author" value={r.authorId} />
                      <input type="hidden" name="target" value={r.targetId} />
                      <button name="op" value="dismiss">
                        Archivar reporte
                      </button>
                    </form>
                  )}
                </div>
              ))}
            </details>
          )}
          {!id ? (
            <Login />
          ) : profile?.suspended || (profile?.suspendedUntil && profile.suspendedUntil>now) ? (
            <p>Tu perfil está suspendido{!profile.suspended&&profile.suspendedUntil?" hasta "+when(profile.suspendedUntil):""}.</p>
          ) : (
            <>
              {me&&<><Dashboard data={data} id={me.id} titles={mine.filter(e=>e.champion===me.id).map(e=>e.title)}/><PushToggle publicKey={pushKey()}/></>}
              <details open={!me}>
                <summary>
                  {me
                    ? "Editar perfil y disponibilidad"
                    : "Completá tu perfil para participar"}
                </summary>
                {profile && !me && (
                  <p>
                    Para participar, agregá PlayStation, Xbox o PC a tu perfil.
                  </p>
                )}
                <Profile me={profile} />
              </details>
              {!!blocks.length && (
                <details>
                  <summary>Bloqueados</summary>
                  {blocks.map((g) => (
                    <Task
                      key={g.id}
                      target={g.id}
                      tab="perfil"
                      op="unblock"
                      label={"Desbloquear a " + g.alias}
                    />
                  ))}
                </details>
              )}
              {me &&
                [false, true].map((past) => (
                  <div key={String(past)}>
                    <h3>
                      {past
                        ? "Historial de partidas"
                        : "Invitaciones y próximas partidas"}
                    </h3>
                    <div className="co-grid">
                      {mine
                        .filter((e) => (e.ends <= now || !!e.champion) === past)
                        .slice(past?(historyPage-1)*6:0,past?historyPage*6:undefined)
                        .map((e) => eventCard(e, true))}
                    </div>
                    {past&&<div className="history-pager">
                      {historyPage>1&&<a href={"/comunidad?hist="+(historyPage-1)+"#perfil"}>← Más recientes</a>}
                      {mine.filter(e=>e.ends<=now||e.champion).length>historyPage*6&&<a href={"/comunidad?hist="+(historyPage+1)+"#perfil"}>Ver anteriores →</a>}
                    </div>}
                    {!mine.some(
                      (e) => (e.ends <= now || !!e.champion) === past,
                    ) && <p>Todavía no hay partidas.</p>}
                  </div>
                ))}
            </>
          )}
        </div>
      </section>
    </div>
  );
}

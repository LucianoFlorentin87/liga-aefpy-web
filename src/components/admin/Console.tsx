"use client";
import { useState, useEffect, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  FaArrowRight,
  FaChartSimple,
  FaCalendarDays,
  FaClipboardCheck,
  FaFileLines,
  FaPeopleGroup,
  FaClockRotateLeft,
  FaSliders,
  FaCircleCheck,
} from "react-icons/fa6";
import type { ControlData } from "./Control";
import { Directory, useDirectory } from "./Directory";
import { operate } from "./operations";

type Game = ControlData["games"][number];
const kickoff = (g: Game) =>
  Date.parse(g.date + "T" + g.time.slice(0, 5) + ":00-03:00");
const short = (date: string) => date.split("-").reverse().slice(0, 2).join("/");
const stamp = (time: string) =>
  new Date(time).toLocaleString("es-PY", {
    timeZone: "America/Asuncion",
    dateStyle: "short",
    timeStyle: "short",
  });
const tabs = [
  "Resumen",
  "Agenda",
  "Gestión",
  "Plantel",
  "Reportes",
  "Historial",
];
const icons = [
  FaChartSimple,
  FaCalendarDays,
  FaClipboardCheck,
  FaPeopleGroup,
  FaFileLines,
  FaClockRotateLeft,
];
function Form({
  action,
  id,
  children,
}: {
  action:
    | "Resultado"
    | "Solicitud"
    | "Formación"
    | "Plantel"
    | "Comunicar"
    | "Carnet"
    | "Aprobar"
    | "Responder";
  id?: string;
  children: React.ReactNode;
}) {
  const [notice, set] = useState(""),
    [busy, start] = useTransition();
  return (
    <form
      className="opsForm"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget,
          d = new FormData(form);
        if (
          ["Comunicar", "Aprobar", "Plantel"].includes(action) &&
          !confirm(
            "¿Confirmás la acción sobre " +
              d.getAll("ids").length +
              " elementos?",
          )
        )
          return;
        d.set("action", action);
        if (id) d.set("id", id);
        start(async () => {
          try {
            const result = await operate(d);
            set(result);
            if (result.startsWith("Enviado")) form.reset();
          } catch {
            set("No se pudo guardar. Actualizá la vista y revisá los datos.");
          }
        });
      }}
    >
      {children}
      <button disabled={busy} className="opsPrimary">
        {busy
          ? "Guardando…"
          : {
              Resultado: "Enviar evidencia",
              Solicitud: "Enviar solicitud",
              Formación: "Guardar formación",
              Plantel: "Aplicar estado",
              Comunicar: "Enviar comunicado",
              Carnet: "Guardar ID",
              Aprobar: "Aprobar selección",
              Responder: "Enviar respuesta",
            }[action]}
      </button>
      <strong role="status">{notice}</strong>
    </form>
  );
}
export function Console({ data: d }: { data: ControlData }) {
  const { team, clubs, players, manage } = d;
  const router = useRouter();
  const [tab, show] = useState(0),
    [now, tick] = useState(0),
    [metric, choose] = useState(0),
    [index, focus] = useState(-1),
    [opponent, compare] = useState(""),
    [filter, select] = useState(""),
    [custom, edit] = useState(false),
    [pins, pin] = useState<number[]>([1, 2, 4]),
    [card, pick] = useState(""),
    [month, move] = useState(""),
    [report, change] = useState("Partidos");
  const key = "aefpy:atajos:" + d.uid;
  useEffect(() => {
    const timer = setInterval(
      () => tick(Date.now()),
      team && tab === 0 ? 1000 : 60000,
    );

    const init = requestAnimationFrame(() => {
      tick(Date.now());

      try {
        const saved = JSON.parse(localStorage.getItem(key) || "null");
        if (Array.isArray(saved)) pin(saved);
      } catch {}
    });
    return () => {
      clearInterval(timer);
      cancelAnimationFrame(init);
    };
  }, [key, team, tab]);
  useEffect(() => {
    const openHash = () => {
      if (location.hash === "#gestion") show(2);
    };
    const frame = requestAnimationFrame(openHash);
    window.addEventListener("hashchange", openHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", openHash);
    };
  }, []);
  const club = (id: string) => clubs.find((c) => c.id === id);
  const name = (id: string) => club(id)?.shortName || "—";
  const pair = (g: Game) => name(g.h) + " vs " + name(g.a);
  const games = d.games.filter((g) => !team || [g.h, g.a].includes(team));
  const played = games.filter((g) => g.played),
    open = games.filter((g) => g.open);
  const next = now ? open.find((g) => kickoff(g) > now) : open[0],
    late = open.filter((g) => kickoff(g) < now);
  const left = Math.max(
    0,
    Math.floor(((next ? kickoff(next) : 0) - now) / 1000),
  );
  const rival =
    opponent ||
    (next && (next.h === team ? next.a : next.h)) ||
    clubs.find((c) => c.id !== team)?.id ||
    "";
  const h2h = played.filter((g) => [g.h, g.a].includes(rival));
  const stats = (id: string) => {
    const list = d.games.filter((g) => g.played && [g.h, g.a].includes(id));
    const scores = list.map((g) =>
      g.h === id ? g.home - g.away : g.away - g.home,
    );
    return [
      list.length,
      scores.filter((x) => x > 0).length,
      scores.filter((x) => x === 0).length,
      scores.filter((x) => x < 0).length,
      list.reduce((s, g) => s + (g.h === id ? g.home : g.away), 0),
    ];
  };
  const days = [...new Set(played.map((g) => g.day))]
    .sort((a, b) => a - b)
    .slice(-8);
  const values = days.map((day) =>
    played
      .filter((g) => g.day === day)
      .reduce(
        (sum, g) =>
          sum +
          [
            team ? (g.h === team ? g.home : g.away) : g.home + g.away,
            g.participation.filter((x) => !team || x === team).length,
            g.cards.filter((x) => !team || x === team).length,
            team
              ? (g.h === team ? g.home - g.away : g.away - g.home) > 0
                ? 3
                : g.home === g.away
                  ? 1
                  : 0
              : 1,
          ][metric],
        0,
      ),
  );
  const at = index < 0 || index >= days.length ? days.length - 1 : index;
  const pending = d.entries.filter((x) => x.state === "Pendiente");
  const warnings = players.filter((p) => p.ban);
  const issues = played.filter((g) => !g.participation.length);
  const tasks: [string, number, number, string?][] = [
    ["Partidos atrasados", late.length, 1],
    ["Sanciones activas", warnings.length, 3],
    ["Envíos en revisión", pending.length, 2],
    ["Inscripciones", d.registration.length, 2],
    ["Casos del comité", d.cases, 2, "/admin/comite"],
    ["Sin participación registrada", issues.length, 1],
  ];
  const active = tasks.filter((t) => t[1]);
  const first = games.find((g) => g.open && kickoff(g) > now) || games.at(-1);
  const ym =
    month || first?.date.slice(0, 7) || new Date().toISOString().slice(0, 7);
  const [y, m] = ym.split("-").map(Number);
  const monthGames = games.filter((g) => g.date.startsWith(ym));
  const p = players.find((p) => p.id === card) || players[0];
  const lineup: string[] = JSON.parse(
    d.entries.find((x) => x.kind === "Formación")?.body || "[]",
  );
  const eligible = players.filter((p) => p.active && !p.ban);
  const tools = useDirectory();
  const rows =
    report === "Partidos"
      ? games.map((g) => [
          g.day,
          g.date,
          pair(g),
          g.label,
          g.played ? g.home + " – " + g.away : "—",
        ])
      : report === "Rendimiento"
        ? clubs
            .filter((c) => !team || c.id === team)
            .map((c) => [c.name, ...stats(c.id)])
        : players.map((p) => [
            p.name,
            name(p.team),
            p.ban ? "Sancionado" : p.active ? "Activo" : "Inactivo",
            p.participations,
            p.goals,
            p.cards,
          ]);
  const headers =
    report === "Partidos"
      ? ["Fecha", "Día", "Encuentro", "Estado", "Resultado"]
      : report === "Rendimiento"
        ? ["Club", "PJ", "PG", "PE", "PP", "GF"]
        : ["Jugador", "Club", "Estado", "PJ", "Goles", "Tarjetas"];
  const filtered = rows.filter((r) => tools.accept(r.join(" "), ""));
  const crest = (id: string) => {
    const c = club(id);
    return c?.logoUrl ? (
      <Image
        unoptimized
        width="46"
        height="46"
        alt={name(id)}
        src={c.logoUrl}
      />
    ) : (
      <b className="opsBadge">{name(id)}</b>
    );
  };
  return (
    <section className="ops" id="gestion" aria-label="Centro de gestión">
      <div className="opsNav">
        {tabs.map((title, i) => {
          const Icon = icons[i];
          return (
            (i !== 3 || manage || team) && (
              <button
                key={title}
                aria-pressed={i === tab}
                onClick={() => show(i)}
              >
                <Icon />
                {title}
              </button>
            )
          );
        })}
      </div>
      <div key={tab} className="opsBody">
        {tab === 0 && (
          <>
            {team && (
              <div className="opsMatch">
                <div>
                  <small>
                    Próximo encuentro {next && " / Fecha " + next.day}
                  </small>
                  <h2>{next ? pair(next) : "A la espera del fixture"}</h2>
                  {next && (
                    <span>
                      {short(next.date)} · {next.time} h
                    </span>
                  )}
                </div>
                {next && (
                  <>
                    <div className="opsLine">
                      {crest(next.h)} vs {crest(next.a)}
                    </div>
                    <div>
                      <small>Faltan</small>
                      <strong>
                        {now
                          ? [
                              Math.floor(left / 86400) + "d",
                              (Math.floor(left / 3600) % 24) + "h",
                              (Math.floor(left / 60) % 60) + "m",
                              (left % 60) + "s",
                            ].join(" ")
                          : "—"}
                      </strong>
                    </div>
                  </>
                )}
              </div>
            )}
            <div className="opsGrid">
              <div className="opsChart">
                <small>{team ? "Mi equipo" : "Liga AEFPY"} / Evolución</small>
                <div className="opsLine spread">
                  <h2>
                    {days.length
                      ? values[at] +
                        " " +
                        (values[at] === 1
                          ? [
                              "gol",
                              "participación",
                              "tarjeta",
                              team ? "punto" : "partido",
                            ]
                          : [
                              "goles",
                              "participaciones",
                              "tarjetas",
                              team ? "puntos" : "partidos",
                            ])[metric]
                      : "Sin resultados"}
                  </h2>
                  <span>{days.length ? "Fecha " + days[at] : ""}</span>
                </div>
                <div className="opsLine">
                  {[
                    "Goles",
                    "Participación",
                    "Disciplina",
                    team ? "Puntos" : "Partidos",
                  ].map((x, i) => (
                    <button
                      key={x}
                      aria-pressed={metric === i}
                      onClick={() => choose(i)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {days.length ? (
                  <div className="opsBars">
                    {days.map((day, i) => (
                      <button
                        key={day}
                        aria-pressed={i === at}
                        onClick={() => focus(i)}
                      >
                        <b>{values[i]}</b>
                        <i
                          style={{
                            height:
                              4 + (70 * values[i]) / Math.max(...values, 1),
                          }}
                        />
                        F{day}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p>El gráfico se activa al finalizar la primera jornada.</p>
                )}
              </div>
              <div className="opsBox">
                <small>Prioridades / {active.length}</small>
                <h2>Para revisar</h2>
                {active.length ? (
                  active.map(([title, n, i, href]) => (
                    <button
                      className="opsRow"
                      key={title}
                      onClick={() => {
                        if (href) router.push(href);
                        else {
                          if (i === 1)
                            select(title === tasks[0][0] ? "late" : "issues");
                          if (i === 3) pick(warnings[0]?.id || "");
                          show(i);
                        }
                      }}
                    >
                      <b>{n}</b>
                      {title}
                      <FaArrowRight />
                    </button>
                  ))
                ) : (
                  <p>
                    <FaCircleCheck /> Todo al día. Acá aparecerán tus tareas
                    pendientes.
                  </p>
                )}
                <div className="opsLine">
                  <button aria-expanded={custom} onClick={() => edit(!custom)}>
                    <FaSliders /> Atajos
                  </button>
                  {tabs.map((x, i) =>
                    i > 0 &&
                    (i !== 3 || team || manage) &&
                    (custom || pins.includes(i)) ? (
                      <button
                        key={x}
                        aria-pressed={custom && pins.includes(i)}
                        onClick={() => {
                          if (!custom) return show(i);
                          const v = pins.includes(i)
                            ? pins.filter((n) => n !== i)
                            : [...pins, i];
                          pin(v);
                          localStorage.setItem(key, JSON.stringify(v));
                        }}
                      >
                        {x}
                      </button>
                    ) : null,
                  )}
                </div>
                {custom && (
                  <p>
                    Elegí tus accesos en este dispositivo. Tocá Atajos para
                    terminar.
                  </p>
                )}
              </div>
            </div>
            {team && (
              <div className="opsBox">
                <div className="opsLine spread">
                  <h2>Frente a frente</h2>
                  <select
                    aria-label="Comparar rival"
                    value={rival}
                    onChange={(e) => compare(e.target.value)}
                  >
                    {clubs
                      .filter((c) => c.id !== team)
                      .map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <table>
                  <thead>
                    <tr>
                      {["Club", "PJ", "PG", "PE", "PP", "GF"].map((x) => (
                        <th key={x}>{x}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[team, rival].map((id) => (
                      <tr key={id}>
                        <td>{name(id)}</td>
                        {stats(id).map((n, j) => (
                          <td key={j}>{n}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p>
                  Antecedentes ·{" "}
                  {h2h
                    .slice(-3)
                    .map(
                      (g) =>
                        name(g.h) +
                        " " +
                        g.home +
                        "–" +
                        g.away +
                        " " +
                        name(g.a),
                    )
                    .join(" / ") || "Sin cruces en esta edición"}
                </p>
              </div>
            )}
          </>
        )}

        {tab === 1 && (
          <div className="opsGrid">
            <div className="opsBox">
              <div className="opsLine spread">
                {[-1, 0, 1].map((n) =>
                  n ? (
                    <button
                      key={n}
                      aria-label={n < 0 ? "Mes anterior" : "Mes siguiente"}
                      onClick={() => {
                        move(
                          new Date(Date.UTC(y, m - 1 + n, 1))
                            .toISOString()
                            .slice(0, 7),
                        );
                        select("");
                      }}
                    >
                      {n < 0 ? "←" : "→"}
                    </button>
                  ) : (
                    <h2 key={n}>
                      {new Date(y, m - 1, 1).toLocaleString("es-PY", {
                        month: "long",
                        year: "numeric",
                      })}
                    </h2>
                  ),
                )}
              </div>
              <div className="opsCalendar">
                {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((s) => (
                  <b key={s}>{s}</b>
                ))}
                {Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
                  const date = ym + "-" + String(i + 1).padStart(2, "0");
                  return (
                    <button
                      key={date}
                      style={{
                        gridColumnStart: i
                          ? undefined
                          : 1 + ((new Date(y, m - 1, 1).getDay() + 6) % 7),
                      }}
                      disabled={!monthGames.some((g) => g.date === date)}
                      aria-pressed={filter === date}
                      onClick={() => select(filter === date ? "" : date)}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
            <div className="opsBox">
              <h2>Agenda de partidos</h2>
              <div className="opsLine">
                {["Mes completo", "Atrasados", "Sin participación"].map(
                  (x, i) => (
                    <button
                      key={x}
                      aria-pressed={filter === ["", "late", "issues"][i]}
                      onClick={() => select(["", "late", "issues"][i])}
                    >
                      {x}
                    </button>
                  ),
                )}
              </div>
              {(filter === "late"
                ? late
                : filter === "issues"
                  ? issues
                  : monthGames.filter((g) => !filter || g.date === filter)
              ).map((g) => (
                <div key={g.id} className="opsItem">
                  <b>
                    {short(g.date)} · {g.time} — {pair(g)}
                  </b>
                  <p>
                    {g.label} {g.played && g.home + " – " + g.away}
                  </p>
                  {manage && (
                    <a href={"/admin/partidos/" + g.id}>Gestionar partido ↗</a>
                  )}
                </div>
              ))}
              {!monthGames.length && !filter && <p>Sin partidos este mes.</p>}
              {((filter === "late" && !late.length) ||
                (filter === "issues" && !issues.length)) && (
                <p>Sin pendientes.</p>
              )}
            </div>
          </div>
        )}
        {tab === 2 && (
          <div className="opsGrid">
            <div className="opsBox">
              <h2>{team ? "Envíos a la liga" : "Acciones de liga"}</h2>
              {team ? (
                <>
                  <details open>
                    <summary>Informar resultado</summary>
                    {open.length ? (
                      <Form action="Resultado">
                        <select name="id" aria-label="Partido">
                          {open.map((g) => (
                            <option key={g.id} value={g.id}>
                              F{g.day} · {pair(g)}
                            </option>
                          ))}
                        </select>
                        <div className="opsScore">
                          {["Local", "Visitante"].map((x, i) => (
                            <label key={x}>
                              {x}
                              <input
                                required
                                type="number"
                                min="0"
                                max="99"
                                name={i ? "away" : "home"}
                              />
                            </label>
                          ))}
                        </div>
                        <label>
                          Captura del marcador · hasta 4 MB
                          <input
                            name="file"
                            type="file"
                            required
                            accept="image/png,image/jpeg,image/webp"
                          />
                        </label>
                        <textarea
                          name="body"
                          maxLength={800}
                          placeholder="Comentarios opcionales"
                          aria-label="Comentarios"
                        />
                        <p>
                          El marcador se publica cuando la liga registra el
                          resultado oficial.
                        </p>
                      </Form>
                    ) : (
                      <p>No hay partidos pendientes.</p>
                    )}
                  </details>
                  <details>
                    <summary>Nueva solicitud</summary>
                    <Form action="Solicitud">
                      <textarea
                        name="body"
                        required
                        maxLength={800}
                        aria-label="Solicitud"
                        placeholder="¿Qué necesitás resolver?"
                      />
                    </Form>
                  </details>
                </>
              ) : manage ? (
                <>
                  <details open>
                    <summary>
                      Inscripciones pendientes · {d.registration.length}
                    </summary>
                    {d.registration.length ? (
                      <Form action="Aprobar">
                        {d.registration.map((r) => (
                          <label key={r.id}>
                            <input name="ids" type="checkbox" value={r.id} />{" "}
                            {r.teamName}
                          </label>
                        ))}
                      </Form>
                    ) : (
                      <p>Sin solicitudes de inscripción.</p>
                    )}
                  </details>
                  <details>
                    <summary>Comunicado a delegados</summary>
                    <Form action="Comunicar">
                      {clubs.map((c) => (
                        <label key={c.id}>
                          <input name="ids" type="checkbox" value={c.id} />{" "}
                          {c.name}
                        </label>
                      ))}
                      <textarea
                        name="body"
                        required
                        maxLength={800}
                        aria-label="Comunicado"
                        placeholder="Escribí el comunicado"
                      />
                    </Form>
                  </details>
                </>
              ) : (
                <p>Las aprobaciones están reservadas a la administración.</p>
              )}
              <Link href="/admin/comite">
                Reclamos y seguimiento en el comité ↗
              </Link>
            </div>
            <div className="opsBox">
              <h2>Seguimiento</h2>
              {!d.entries.some((e) => e.kind !== "Formación") && (
                <p>Por ahora no hay envíos.</p>
              )}
              {d.entries
                .filter((e) => e.kind !== "Formación")
                .map((e) => {
                  const g = games.find((g) => g.id === e.subject);
                  return (
                    <details key={e.id}>
                      <summary>
                        {name(e.teamId)} · {e.kind} · {e.state}
                      </summary>
                      <small>{stamp(e.createdAt)}</small>
                      <p>
                        {g && pair(g) + " · "}
                        {e.body}
                      </p>
                      {e.kind === "Resultado" && (
                        <a
                          target="_blank"
                          rel="noreferrer"
                          href={"/admin/evidencia/" + e.id}
                        >
                          Ver captura ↗
                        </a>
                      )}
                      {e.answer && <p>Respuesta · {e.answer}</p>}
                      {manage && e.state === "Pendiente" && (
                        <Form action="Responder" id={e.id}>
                          <select name="state" aria-label="Resolución">
                            {(g
                              ? ["Validado", "Observado"]
                              : ["Respondida"]
                            ).map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                          <textarea
                            required
                            name="body"
                            maxLength={800}
                            aria-label="Respuesta"
                            placeholder="Respuesta al delegado"
                          />
                        </Form>
                      )}
                      {manage && g && (
                        <a href={"/admin/partidos/" + g.id}>
                          Revisar y cargar resultado oficial ↗
                        </a>
                      )}
                    </details>
                  );
                })}
            </div>
          </div>
        )}
        {tab === 3 && (
          <div className="opsGrid">
            <div className="opsBox">
              <h2>{team ? "Carnet digital" : "Gestión de planteles"}</h2>
              {team && p ? (
                <>
                  <select
                    aria-label="Jugador"
                    onChange={(e) => pick(e.target.value)}
                    value={p.id}
                  >
                    {players.map((x) => (
                      <option value={x.id} key={x.id}>
                        {x.num} · {x.name} {x.ban ? " · Sanción" : ""}
                      </option>
                    ))}
                  </select>
                  <div className="opsPass">
                    <small>
                      {d.season} / {name(team)}
                    </small>
                    {p.photo ? (
                      <Image
                        width={94}
                        height={94}
                        unoptimized
                        src={p.photo}
                        alt={p.name}
                      />
                    ) : (
                      crest(team)
                    )}
                    <h2>
                      #{p.num} {p.name}
                    </h2>
                    <p>eFootball · {p.game || "Sin ID"}</p>
                    <b>
                      {p.ban
                        ? "Sancionado"
                        : p.active
                          ? "Habilitado"
                          : "Inactivo"}
                    </b>
                    <p>
                      {p.participations} PJ · {p.goals} goles · {p.cards}{" "}
                      tarjetas
                    </p>
                  </div>
                  <Form action="Carnet" id={p.id} key={p.id}>
                    <input
                      name="body"
                      maxLength={48}
                      aria-label="ID de eFootball"
                      placeholder="ID de eFootball"
                      defaultValue={p.game || ""}
                    />
                  </Form>
                </>
              ) : manage ? (
                <Form action="Plantel">
                  <select name="status" aria-label="Estado a aplicar">
                    <option value="ACTIVO">Activar</option>
                    <option value="INACTIVO">Desactivar</option>
                  </select>
                  <div className="opsScroll">
                    {players.map((x) => (
                      <label key={x.id}>
                        <input
                          name="ids"
                          type="checkbox"
                          disabled={x.ban}
                          value={x.id}
                        />{" "}
                        {name(x.team)} · {x.name} ·{" "}
                        {x.ban ? "Sanción" : x.active ? "Activo" : "Inactivo"}
                      </label>
                    ))}
                  </div>
                </Form>
              ) : (
                <p>Agregá jugadores para emitir carnets.</p>
              )}
            </div>
            <div className="opsBox">
              {team ? (
                <>
                  <h2>Formación · 4-3-3</h2>
                  <p>
                    Plan táctico privado. Los demás habilitados quedan como
                    suplentes.
                  </p>
                  <Form action="Formación">
                    <div className="opsPitch">
                      {[3, 3, 4, 1].map((count, row) => (
                        <div key={row}>
                          {Array.from({ length: count }, (_, j) => {
                            const n = [0, 3, 6, 10][row] + j;
                            return (
                              <select
                                name="slot"
                                key={n}
                                aria-label={"Puesto " + (n + 1)}
                                defaultValue={lineup[n] || ""}
                              >
                                <option value="">
                                  {["DEL", "MED", "DEF", "ARQ"][row]}
                                </option>
                                {eligible.map((x) => (
                                  <option value={x.id} key={x.id}>
                                    {x.num} {x.name}
                                  </option>
                                ))}
                              </select>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </Form>
                  <p>
                    Suplentes ·{" "}
                    {eligible
                      .filter((x) => !lineup.includes(x.id))
                      .map((x) => x.name)
                      .join(", ") || "—"}
                  </p>
                </>
              ) : (
                <>
                  <h2>Control disciplinario</h2>
                  {warnings.map((x) => (
                    <p key={x.id}>
                      {name(x.team)} · {x.name} · Sanción activa
                    </p>
                  ))}
                  {!warnings.length && <p>Sin jugadores sancionados.</p>}
                  <Link href="/admin/jugadores">Abrir jugadores ↗</Link>
                </>
              )}
            </div>
          </div>
        )}
        {tab === 4 && (
          <div className="opsBox">
            <h2>Centro de reportes</h2>
            <div className="opsLine">
              {[
                "Partidos",
                "Rendimiento",
                ...(manage || team ? ["Jugadores"] : []),
              ].map((x) => (
                <button
                  key={x}
                  aria-pressed={report === x}
                  onClick={() => {
                    change(x);
                    tools.search("");
                  }}
                >
                  {x}
                </button>
              ))}
            </div>
            <Directory
              report
              tools={tools}
              title={report}
              rows={filtered}
              headers={headers}
            />
            <div className="opsScroll">
              <table>
                <thead>
                  <tr>
                    {headers.map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((r, i) => (
                    <tr key={i}>
                      {r.map((x, k) => (
                        <td key={k}>{x}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!filtered.length && <p>Sin registros para este filtro.</p>}
            </div>
          </div>
        )}
        {tab === 5 && (
          <div className="opsBox">
            <h2>Movimientos recientes</h2>
            <div className="opsScroll">
              {d.history.map((x) => (
                <div className="opsItem" key={x.id}>
                  <b>
                    {x.label} · {stamp(x.time)}
                  </b>
                  <p>{x.text}</p>
                </div>
              ))}
              {!d.history.length && <p>Todavía no hay movimientos.</p>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

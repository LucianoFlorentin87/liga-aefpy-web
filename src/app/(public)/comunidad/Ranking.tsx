import Image from "next/image";
import { FaCrown, FaFire, FaMedal, FaTrophy } from "react-icons/fa6";
import { level, stats, since } from "./stats";
import type { competition } from "./standings";
import { platforms } from "./platforms";
import { when } from "./data";
type Data = Awaited<ReturnType<typeof competition>>;
export function Level({ xp }: { xp: number }) {
  const l = level(xp);
  return (
    <div className={"xp grade" + l.tier}>
      <div>
        <b>
          <FaMedal /> {l.name} · Nivel {l.n}
        </b>
        <span>{xp} XP</span>
      </div>
      <progress max={100} value={l.progress} aria-label="Progreso de nivel" />
    </div>
  );
}
export function Ranking({
  data,
  period,
  device,
  now,
  id,
}: {
  data: Data;
  period: string;
  device: string;
  now: Date;
  id: string | null;
}) {
  const scope = ["week", "month", "total"].includes(period) ? period : "week";
  const filter = platforms.includes(device) ? device : "";
  const from = since(scope, now);
  const rows = data.people
    .filter((p) => !filter || p.platforms.includes(filter))
    .map((p) => ({
      ...p,
      ...stats(
        p.id,
        (data.games.get(p.id) ?? []).filter((g) => g.date >= from),
      ),
    }))
    .filter((r) => r.played)
    .sort(
      (a, b) =>
        b.points - a.points ||
        b.gf - b.ga - (a.gf - a.ga) ||
        b.gf - a.gf ||
        a.alias.localeCompare(b.alias),
    );
  const url = (s: string, d: string) =>
    "/comunidad?period=" + s + "&device=" + d + "#ranking";
  return (
    <section id="ranking">
      <div className="co-wrap">
        <strong>
          <FaTrophy /> Amistosos confirmados
        </strong>
        <h2>Ranking de Comunidad.</h2>
        <div className="rank-controls">
          <div>
            {[
              ["week", "Semanal"],
              ["month", "Mensual"],
              ["total", "Histórico"],
            ].map(([s, name]) => (
              <a key={s} aria-current={scope === s} href={url(s, filter)}>
                {name}
              </a>
            ))}
          </div>
          <div>
            {["", ...platforms].map((d) => (
              <a key={d} aria-current={d === filter} href={url(scope, d)}>
                {d || "Todas"}
              </a>
            ))}
          </div>
        </div>
        {!rows.length ? (
          <p>Todavía no hay resultados confirmados para esta selección.</p>
        ) : (
          <>
            <div className="podium">
              {rows.slice(0, 3).map((p, i) => (
                <article key={p.id}>
                  <span>
                    {i === 0 ? <FaCrown /> : <FaMedal />} {i + 1}º
                  </span>
                  <div className="rank-face">
                    {p.photo ? (
                      <Image
                        src={p.photo}
                        alt=""
                        width={72}
                        height={72}
                        unoptimized
                      />
                    ) : (
                      p.alias.slice(0, 2).toUpperCase()
                    )}
                  </div>
                  <h3>{p.alias}</h3>
                  <b>{p.points} pts</b>
                  <small>{p.wins} victorias</small>
                </article>
              ))}
            </div>
            <div className="rank-table">
              <table>
                <thead>
                  <tr>
                    {[
                      "Pos.",
                      "Jugador",
                      "PJ",
                      "G",
                      "E",
                      "P",
                      "DG",
                      "Racha",
                      "Pts",
                    ].map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p, i) => (
                    <tr key={p.id} className={p.id === id ? "my-row" : ""}>
                      <td>{i + 1}</td>
                      <td>
                        {p.alias}
                        {p.id === id && " · Vos"}
                      </td>
                      <td>{p.played}</td>
                      <td>{p.wins}</td>
                      <td>{p.draws}</td>
                      <td>{p.losses}</td>
                      <td>{p.gf - p.ga}</td>
                      <td>
                        {p.streak > 1 && <FaFire />} {p.streak}
                      </td>
                      <td>{p.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <p className="rank-note">
          Victoria +3 · Empate +1 · Derrota 0 · Abandono o ausencia sancionada
          −1. Desempate por diferencia de gol y goles a favor. Semana desde el
          lunes, hora de Paraguay.
        </p>
      </div>
    </section>
  );
}
export function Dashboard({
  data,
  id,
  titles,
}: {
  data: Data;
  id: string;
  titles: string[];
}) {
  const s = data.record(id);
  const rivals = [...new Set(s.history.map((h) => h.opponent))].filter((r) =>
    data.aliases.has(r),
  );
  return (
    <div className="career">
      <div>
        <strong>Mi rendimiento</strong>
        <h3>Estadísticas de amistosos</h3>
        <Level xp={s.xp} />
        <div className="metrics">
          {[
            [s.played, "Jugados"],
            [s.rate + "%", "Victorias"],
            [s.gf, "Goles a favor"],
            [s.ga, "En contra"],
          ].map(([v, k]) => (
            <div key={k}>
              <b>{v}</b>
              {k}
            </div>
          ))}
        </div>
        <p>
          {s.wins} victorias · {s.draws} empates · {s.losses} derrotas
        </p>
        <div className="form-five">
          Últimos cinco{" "}
          {s.history.slice(0, 5).map((h, i) => (
            <span
              className={h.outcome}
              key={i}
              title={h.scored + " – " + h.conceded}
            >
              {h.outcome}
            </span>
          ))}
        </div>
        <small>
          20 XP por partido, 30 extra por victoria o 10 por empate. Una sanción
          resta 40 XP.
        </small>
      </div>
      <div>
        <strong>
          <FaTrophy /> Vitrina de trofeos
        </strong>
        {titles.length ? (
          titles.map((t, i) => (
            <p key={i}>
              <FaTrophy /> {t}
            </p>
          ))
        ) : (
          <p>Tu próxima copa tiene lugar acá.</p>
        )}
        <h3>Frente a frente</h3>
        {rivals.length ? (
          rivals.map((r) => {
            const games = s.history.filter((h) => h.opponent === r);
            return (
              <details key={r}>
                <summary>
                  {data.aliases.get(r)} · {games.length} PJ
                </summary>
                {games.map((g, i) => (
                  <p key={i}>
                    {when(new Date(g.date))} · {g.scored} – {g.conceded} (
                    {g.outcome})
                  </p>
                ))}
              </details>
            );
          })
        ) : (
          <p>Confirmá tu primer resultado para ver el historial.</p>
        )}
      </div>
    </div>
  );
}

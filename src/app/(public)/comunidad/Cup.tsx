import type { Meetup } from "@prisma/client";
import { FaTrophy } from "react-icons/fa6";
import { change } from "./actions";
import { bracket, knockout } from "./bracket";
import { Popup } from "./controls";

type CupData = Meetup & {
  entries: { gamerId: string; joinedAt: Date; gamer: { alias: string } }[];
};
export function Cup({
  cup,
  viewer,
  now,
  tab,
}: {
  cup: CupData;
  viewer: string | null;
  now: Date;
  tab: string;
}) {
  const players = new Map(cup.entries.map((e) => [e.gamerId, e.gamer.alias]));
  const rounds = bracket(cup.entries, cup.winners);
  const started = cup.starts <= now;
  const edit = started && viewer === cup.hostId && !cup.champion;
  const elimination = cup.format === knockout;
  function decide(ids: string[], index: number) {
    return (
      <form action={change}>
        <input type="hidden" name="op" value="winner" />
        <input type="hidden" name="target" value={cup.id} />
        <input type="hidden" name="tab" value={tab} />
        <input type="hidden" name="index" value={index} />
        <select aria-label="Ganador" required name="winner" defaultValue="">
          <option value="" disabled>
            Elegí ganador
          </option>
          {ids.map((id) => (
            <option key={id} value={id}>
              {players.get(id)}
            </option>
          ))}
        </select>
        <button className="co-mini">Confirmar</button>
      </form>
    );
  }
  return (
    <>
      <div
        className="cup-cover"
        style={
          cup.cover
            ? {
                backgroundImage:
                  "linear-gradient(0deg,#00004be8,transparent),url(" +
                  cup.cover +
                  ")",
              }
            : undefined
        }
      >
        <b>{cup.format}</b>
        {cup.prize && (
          <span>
            <FaTrophy /> {cup.prize}
          </span>
        )}
      </div>
      {cup.champion && (
        <b className="winner">
          <FaTrophy /> Campeón ·{" "}
          {players.get(cup.champion) ?? "Jugador retirado"}
        </b>
      )}
      {(elimination || edit) && (
        <Popup
          small
          label={elimination ? "Ver llaves" : "Definir campeón"}
          title={cup.title}
        >
          <div className="rounds">
            <strong>{cup.format}</strong>
            {!started && (
              <p>
                Cuadro provisional. Los cruces se fijan al comenzar el torneo.
              </p>
            )}
            {edit && (
              <p>
                Confirmá cada ganador solo con el resultado final. No se puede
                deshacer.
              </p>
            )}
            {players.size < 2 ? (
              <p>Se necesitan al menos dos participantes.</p>
            ) : elimination ? (
              rounds.map((pairs, i) => (
                <div key={i}>
                  <h4>
                    {pairs.length === 1
                      ? "Final"
                      : pairs.length === 2
                        ? "Semifinales"
                        : pairs.length === 4
                          ? "Cuartos de final"
                          : "Ronda " + (i + 1)}
                  </h4>
                  {pairs.map((p) => (
                    <div key={p.index} className="pair">
                      {[p.left, p.right].map((id, j) => (
                        <div
                          key={j}
                          className={id && id === p.winner ? "won" : ""}
                        >
                          {id
                            ? players.get(id)
                            : p.bye
                              ? "Pase directo"
                              : "Por definir"}{" "}
                          {id && id === p.winner && "✓"}
                        </div>
                      ))}
                      {edit &&
                        p.left &&
                        p.right &&
                        !p.winner &&
                        decide([p.left, p.right], p.index)}
                    </div>
                  ))}
                </div>
              ))
            ) : (
              decide([...players.keys()], 0)
            )}
          </div>
        </Popup>
      )}
    </>
  );
}

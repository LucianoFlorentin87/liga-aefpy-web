import { Popup } from "./controls";
import { reportScore } from "./results";
import Image from "next/image";
type Result = {
  state: string;
  home: number;
  away: number;
  reporter: string;
  incident: string | null;
  decision: string | null;
  evidence: string | null;
};
export function Score({
  match,
  home,
  away,
  viewer,
  result,
  canReport,
}: {
  match: string;
  home: string;
  away: string;
  viewer: string;
  result: Result | null;
  canReport: boolean;
}) {
  const own = result?.reporter === viewer;
  const pending = result?.state === "pending";
  return (
    <div className="score-zone">
      {result && (
        <div className="final-score">
          <b>
            {result.state === "void"
              ? "Anulado"
              : pending
                ? own
                  ? "Esperando confirmación"
                  : "Confirmá el resultado"
                : result.state === "disputed"
                  ? "En revisión"
                  : "Confirmado"}
          </b>
          {result.state !== "void" &&
            (!result.incident ||
              result.state === "confirmed" ||
              result.incident === "Marcador rechazado") && (
              <span>
                {home} {result.home} – {result.away} {away}
              </span>
            )}
          {result.incident && <small>{result.incident}</small>}
          {result.decision && <small>{result.decision}</small>}
        </div>
      )}
      {(!result || (pending && !own)) && (
        <Popup
          small
          label={result ? "Revisar marcador" : "Registrar resultado"}
          title="Resultado del amistoso"
        >
          <form className="score-form" action={reportScore}>
            <input type="hidden" name="match" value={match} />
            <div className="score-pair">
              {[home, away].map((name, i) => (
                <label key={i}>
                  {name}
                  <input
                    type="number"
                    required
                    min={0}
                    max={99}
                    name={i ? "away" : "home"}
                    readOnly={!!result}
                    defaultValue={
                      result ? (i ? result.away : result.home) : undefined
                    }
                    placeholder="0"
                  />
                </label>
              ))}
            </div>
            {result ? (
              <>
                {result.evidence && (
                  <Image
                    src={result.evidence}
                    alt="Captura del marcador"
                    width={600}
                    height={350}
                    unoptimized
                  />
                )}
                <button className="co-btn" name="op" value="confirm">
                  Confirmar resultado
                </button>
                <button className="co-mini" name="op" value="dispute">
                  Rechazar y solicitar revisión
                </button>
              </>
            ) : (
              <>
                <label>
                  Captura opcional · Hasta 2 MB
                  <input
                    type="file"
                    name="proof"
                    accept="image/jpeg,image/png,image/webp"
                  />
                </label>
                <p>
                  El rival deberá confirmar el marcador antes de sumar puntos.
                </p>
                <button className="co-btn" name="op" value="score">
                  Enviar al rival
                </button>
                <small>Incidencias para revisión administrativa</small>
                <button
                  className="co-mini"
                  formNoValidate
                  name="op"
                  value="quit"
                >
                  Reportar abandono del rival
                </button>
                {canReport && (
                  <button
                    className="co-mini"
                    formNoValidate
                    name="op"
                    value="absence"
                  >
                    Reportar incomparecencia
                  </button>
                )}
              </>
            )}
          </form>
        </Popup>
      )}
    </div>
  );
}

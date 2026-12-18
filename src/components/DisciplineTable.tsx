import type { DisciplineRow } from "@/lib/stats";
import { EmptyState } from "@/components/EmptyState";
import { PlayerCardThumb } from "@/components/PlayerCardThumb";
import { CardIcon } from "@/components/CardIcon";

export function DisciplineTable({ rows, limit }: { rows: DisciplineRow[]; limit?: number }) {
  const data = limit ? rows.slice(0, limit) : rows;

  if (data.length === 0) {
    return <EmptyState title="Sin datos registrados" hint="Todavía no hay tarjetas cargadas." />;
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Jugador</th>
            <th>Equipo</th>
            <th className="text-center">PJ</th>
            <th className="text-center">
              <CardIcon color="yellow" />
            </th>
            <th className="text-center">
              <CardIcon color="red" />
            </th>
            <th className="text-center">Sanciones</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.playerId}>
              <td data-field="Jugador" className="font-semibold text-[var(--color-navy-900)]">
                <span className="flex items-center gap-2">
                  <PlayerCardThumb name={row.playerName} cardImageUrl={row.cardImageUrl} size={136} />
                  {row.playerName}
                </span>
              </td>
              <td data-field="Equipo">{row.teamName}</td>
              <td data-field="PJ" className="text-center">{row.matchesPlayed}</td>
              <td data-field="Amarillas" className="text-center font-semibold">{row.yellowCards}</td>
              <td data-field="Rojas" className="text-center font-semibold text-[var(--football-card-red)]">{row.redCards}</td>
              <td data-field="Sanciones" className="text-center">
                {row.sanctionsCount === 0 ? (
                  row.sanctionsCount
                ) : (
                  <span className="inline-flex items-center gap-1.5">
                    {row.sanctionsCount}
                    <span className={`badge ${row.hasActiveSanction ? "badge-red" : "badge-green"}`}>
                      {row.hasActiveSanction ? "Sancionado" : "Cumplida"}
                    </span>
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

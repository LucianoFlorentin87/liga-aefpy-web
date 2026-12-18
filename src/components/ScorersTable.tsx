import type { ScorerRow } from "@/lib/stats";
import { EmptyState } from "@/components/EmptyState";
import { PlayerCardThumb } from "@/components/PlayerCardThumb";

export function ScorersTable({ rows, limit }: { rows: ScorerRow[]; limit?: number }) {
  const data = limit ? rows.slice(0, limit) : rows;

  if (data.length === 0) {
    return <EmptyState title="Sin datos registrados" hint="Todavía no hay goles cargados." />;
  }

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Pos</th>
            <th>Jugador</th>
            <th>Equipo</th>
            <th className="text-center">Goles</th>
            <th className="text-center">PJ</th>
            <th className="text-center">Promedio</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={row.playerId}>
              <td data-field="Pos" className="font-semibold text-[var(--color-gray-500)]">{index + 1}</td>
              <td data-field="Jugador" className="font-semibold text-[var(--color-navy-900)]">
                <span className="flex items-center gap-2">
                  <PlayerCardThumb name={row.playerName} cardImageUrl={row.cardImageUrl} size={136} />
                  {row.playerName}
                </span>
              </td>
              <td data-field="Equipo">{row.teamName}</td>
              <td data-field="Goles" className="text-center font-bold text-[var(--color-red-accent)]">{row.goals}</td>
              <td data-field="PJ" className="text-center">{row.matchesPlayed}</td>
              <td data-field="Promedio" className="text-center">{row.average.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

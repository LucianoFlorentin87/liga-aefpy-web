"use client";
import { Portrait } from "./Portrait";
import { Directory, useDirectory } from "./Directory";

import { useActionState, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import type { PlayerPosition, PlayerStatus } from "@prisma/client";
import {
  positionLabel,
  playerFullName,
  mapEfhubPosition,
  splitEfhubName,
  MAX_FEATURED_PLAYERS_PER_TEAM,
} from "@/lib/format";
import { Modal } from "@/components/admin/Modal";
import { ActiveStatusBadge } from "@/components/StatusBadge";
import { EfhubCardPicker } from "@/components/admin/EfhubCardPicker";
import {
  createPlayerAction,
  updatePlayerAction,
  togglePlayerStatusAction,
  toggleFeaturedPlayerAction,
  deletePlayerAction,
  setPlayerEfhubCardAction,
  clearPlayerEfhubCardAction,
  type FormState,
  type EfhubCardInput,
} from "@/app/admin/(protected)/jugadores/actions";

type PlayerRow = {
  portrait?: { image: string } | null;
  id: string;
  firstName: string;
  lastName: string | null;
  jerseyNumber: number;
  position: PlayerPosition;
  status: PlayerStatus;
  birthDate: Date | null;
  teamId: string;
  team: { id: string; name: string };
  featuredOnTeamCard: boolean;
  efhubCard: {
    name: string;
    cardImageUrl: string | null;
    overall: number | null;
    position: string | null;
  } | null;
  _count: {
    goals: number;
    cards: number;
    sanctions: number;
    participations: number;
  };
};

type TeamOption = { id: string; name: string };

const POSITIONS: PlayerPosition[] = [
  "ARQUERO",
  "DEFENSOR",
  "MEDIOCAMPISTA",
  "DELANTERO",
];
const emptyState: FormState = {};

function toInputDate(date: Date | null) {
  if (!date) return "";
  return new Date(date).toISOString().slice(0, 10);
}

function PlayerForm({
  mode,
  player,
  defaultTeamId,
  teams,
  onDone,
}: {
  mode: "create" | "edit";
  player?: PlayerRow;
  defaultTeamId?: string;
  teams: TeamOption[];
  onDone: () => void;
}) {
  const action = mode === "create" ? createPlayerAction : updatePlayerAction;
  const [state, formAction, pending] = useActionState(action, emptyState);

  // Nombre, apellido y posición se vuelven controlados para que, al crear
  // un jugador, elegir una carta de eFHUB pueda autocompletarlos. En modo
  // "edit" arrancan con los datos del jugador, igual que antes.
  const [firstName, setFirstName] = useState(player?.firstName ?? "");
  const [lastName, setLastName] = useState(player?.lastName ?? "");
  const [position, setPosition] = useState<PlayerPosition>(
    player?.position ?? "DELANTERO",
  );

  // Sólo se usa en modo "create": la carta elegida todavía no se puede
  // guardar (no existe el jugador), así que viaja como JSON en un input
  // oculto y createPlayerAction la vincula recién al crearlo.
  const [pickedCard, setPickedCard] = useState<EfhubCardInput | null>(null);
  const [editCard, setEditCard] = useState(player?.efhubCard ?? null);

  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

  return (
    <form action={formAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {mode === "edit" && <input type="hidden" name="id" value={player!.id} />}
      {mode === "create" && pickedCard && (
        <input
          type="hidden"
          name="efhubCard"
          value={JSON.stringify(pickedCard)}
        />
      )}

      {mode === "create" && (
        <EfhubCardPicker
          selected={
            pickedCard
              ? {
                  name: pickedCard.name,
                  cardImageUrl: pickedCard.cardImageUrl,
                  overall: pickedCard.overall,
                  position: pickedCard.position,
                }
              : null
          }
          onPick={(card) => {
            setPickedCard(card);
            const { firstName: fn, lastName: ln } = splitEfhubName(card.name);
            setFirstName(fn);
            setLastName(ln);
            setPosition(mapEfhubPosition(card.position));
          }}
          onClear={() => setPickedCard(null)}
        />
      )}

      <div>
        <label className="field-label">Nombre</label>
        <input
          name="firstName"
          required
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          className="input"
        />
      </div>
      <div>
        <label className="field-label">Apellido (opcional)</label>
        <input
          name="lastName"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          className="input"
        />
      </div>
      <div>
        <label className="field-label">Número de camiseta</label>
        <input
          name="jerseyNumber"
          type="number"
          min={0}
          max={99}
          required
          defaultValue={player?.jerseyNumber}
          className="input"
        />
      </div>
      <div>
        <label className="field-label">Posición</label>
        <select
          name="position"
          required
          value={position}
          onChange={(e) => setPosition(e.target.value as PlayerPosition)}
          className="input"
        >
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {positionLabel(p)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="field-label">Equipo</label>
        <select
          name="teamId"
          required
          defaultValue={player?.teamId ?? defaultTeamId ?? ""}
          className="input"
        >
          <option value="" disabled>
            Seleccionar…
          </option>
          {teams.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="field-label">Fecha de nacimiento (opcional)</label>
        <input
          name="birthDate"
          type="date"
          defaultValue={toInputDate(player?.birthDate ?? null)}
          className="input"
        />
      </div>
      <div>
        <label className="field-label">Estado</label>
        <select
          name="status"
          required
          defaultValue={player?.status ?? "ACTIVO"}
          className="input"
        >
          <option value="ACTIVO">Activo</option>
          <option value="INACTIVO">Inactivo</option>
        </select>
      </div>

      {mode === "edit" && player && (
        <EfhubCardPicker
          selected={editCard}
          onPick={async (card) => {
            const result = await setPlayerEfhubCardAction(player.id, card);
            if (result.error) return result.error;
            setEditCard({
              name: card.name,
              cardImageUrl: card.cardImageUrl,
              overall: card.overall,
              position: card.position,
            });
          }}
          onClear={async () => {
            await clearPlayerEfhubCardAction(player.id);
            setEditCard(null);
          }}
        />
      )}

      {state.error && (
        <p className="field-error sm:col-span-2">{state.error}</p>
      )}

      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending
            ? "Guardando…"
            : mode === "create"
              ? "Crear jugador"
              : "Guardar cambios"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-outline">
          Cancelar
        </button>
      </div>
    </form>
  );
}

export function PlayersManager({
  players,
  teams,
  initialTeamId = "",
}: {
  players: PlayerRow[];
  teams: TeamOption[];
  initialTeamId?: string;
}) {
  const tools = useDirectory();
  const [panel, setPanel] = useState<{
    mode: "create" | "edit";
    player?: PlayerRow;
    defaultTeamId?: string;
  } | null>(null);
  const [teamFilter, setTeamFilter] = useState(initialTeamId);

  const filtered = players.filter(
    (p) =>
      (!teamFilter || p.teamId === teamFilter) &&
      tools.accept(
        playerFullName(p) + " " + p.jerseyNumber,
        p.status,
        p.position,
      ),
  );

  // Sobre TODOS los jugadores (no filtered): el tope es por equipo, así que
  // tiene que valer igual aunque el filtro de arriba esté mostrando sólo
  // otro equipo en este momento.
  const featuredCountByTeam = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of players) {
      if (p.featuredOnTeamCard)
        counts.set(p.teamId, (counts.get(p.teamId) ?? 0) + 1);
    }
    return counts;
  }, [players]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-extrabold text-[var(--color-navy-900)]">
          Jugadores
        </h1>
        <div className="player-filters flex items-center gap-2">
          <select
            aria-label="Filtrar jugadores por equipo"
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="input !w-auto"
          >
            <option value="">Todos los equipos</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          <button
            className="btn btn-primary"
            onClick={() =>
              setPanel({
                mode: "create",
                defaultTeamId: teamFilter || undefined,
              })
            }
            disabled={teams.length === 0}
          >
            + Nuevo jugador
          </button>
        </div>
      </div>

      {teams.length === 0 && (
        <p className="admin-notice admin-notice-warning" role="status">
          Primero cargá al menos un equipo en Torneo → Equipos.
        </p>
      )}

      <Directory
        tools={tools}
        title="Jugadores"
        headers={[
          "Jugador",
          "Equipo",
          "Dorsal",
          "Posición",
          "Goles",
          "Tarjetas",
          "Estado",
        ]}
        rows={filtered.map((p) => [
          playerFullName(p),
          p.team.name,
          p.jerseyNumber,
          positionLabel(p.position),
          p._count.goals,
          p._count.cards,
          p.status,
        ])}
      />
      <Modal
        open={!!panel}
        onClose={() => setPanel(null)}
        title={panel?.mode === "create" ? "Crear jugador" : "Editar jugador"}
      >
        {panel && (
          <PlayerForm
            mode={panel.mode}
            player={panel.player}
            defaultTeamId={panel.defaultTeamId}
            teams={teams}
            onDone={() => setPanel(null)}
          />
        )}
      </Modal>

      <div className="card p-3 sm:p-5">
        {filtered.length === 0 ? (
          <p className="empty-state">
            <strong>Sin datos registrados</strong>
          </p>
        ) : (
          <div className="table-scroll">
            <table className="data-table roster-table">
              <thead>
                <tr>
                  <th>N°</th>
                  <th>Jugador</th>
                  <th>Equipo</th>
                  <th>Posición</th>
                  <th>Estado</th>
                  <th className="text-center">Destacado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => {
                  const hasRelated =
                    p._count.goals > 0 ||
                    p._count.cards > 0 ||
                    p._count.sanctions > 0 ||
                    p._count.participations > 0;
                  return (
                    <tr key={p.id}>
                      <td className="font-bold text-[var(--color-gray-500)]">
                        {p.jerseyNumber}
                      </td>
                      <td className="font-semibold text-[var(--color-navy-900)]">
                        <span className="flex items-center gap-2">
                          <Portrait
                            id={p.id}
                            name={playerFullName(p)}
                            photo={p.portrait?.image}
                            card={p.efhubCard?.cardImageUrl}
                          />
                          {playerFullName(p)}
                        </span>
                      </td>
                      <td>{p.team.name}</td>
                      <td>{positionLabel(p.position)}</td>
                      <td>
                        <ActiveStatusBadge status={p.status} />
                      </td>
                      <td className="text-center">
                        {(() => {
                          const atLimit =
                            (featuredCountByTeam.get(p.teamId) ?? 0) >=
                            MAX_FEATURED_PLAYERS_PER_TEAM;
                          const disabled = !p.featuredOnTeamCard && atLimit;
                          return (
                            <form action={toggleFeaturedPlayerAction}>
                              <input type="hidden" name="id" value={p.id} />
                              <button
                                type="submit"
                                disabled={disabled}
                                title={
                                  p.featuredOnTeamCard
                                    ? "Quitar de destacados en Equipos"
                                    : disabled
                                      ? `Ya hay ${MAX_FEATURED_PLAYERS_PER_TEAM} jugadores destacados en este equipo`
                                      : "Destacar en la vista previa de Equipos"
                                }
                                className={`text-lg leading-none ${p.featuredOnTeamCard ? "text-[var(--color-amber-text)]" : "text-[var(--color-gray-300)] hover:text-[var(--color-gray-500)]"} ${disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"}`}
                              >
                                {p.featuredOnTeamCard ? "★" : "☆"}
                              </button>
                            </form>
                          );
                        })()}
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <Link
                            href={`/admin/jugadores/${p.id}`}
                            className="btn btn-ghost !px-2 !py-1 text-xs"
                          >
                            Estadísticas
                          </Link>
                          <button
                            className="btn btn-ghost !px-2 !py-1 text-xs"
                            onClick={() =>
                              setPanel({ mode: "edit", player: p })
                            }
                          >
                            Editar
                          </button>
                          <form action={togglePlayerStatusAction}>
                            <input type="hidden" name="id" value={p.id} />
                            <button className="btn btn-ghost !px-2 !py-1 text-xs">
                              {p.status === "ACTIVO" ? "Desactivar" : "Activar"}
                            </button>
                          </form>
                          <form
                            action={deletePlayerAction}
                            onSubmit={(e) => {
                              if (hasRelated) {
                                e.preventDefault();
                                alert(
                                  "Este jugador tiene goles, tarjetas o sanciones asociadas: desactivalo en vez de eliminarlo.",
                                );
                                return;
                              }
                              if (!confirm(`¿Eliminar a ${playerFullName(p)}?`))
                                e.preventDefault();
                            }}
                          >
                            <input type="hidden" name="id" value={p.id} />
                            <button className="btn btn-danger !px-2 !py-1 text-xs">
                              Eliminar
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

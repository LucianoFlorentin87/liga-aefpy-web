"use client";
import { Portrait } from "./Portrait";
import { Directory, useDirectory } from "./Directory";

import { useActionState, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import type { Team, PlayerPosition, PlayerStatus } from "@prisma/client";
import {
  positionLabel,
  playerFullName,
  mapEfhubPosition,
  splitEfhubName,
  MAX_FEATURED_PLAYERS_PER_TEAM,
} from "@/lib/format";
import { ActiveStatusBadge } from "@/components/StatusBadge";
import { LogoFileInput } from "@/components/admin/LogoFileInput";
import { Modal } from "@/components/admin/Modal";
import { EfhubCardPicker } from "@/components/admin/EfhubCardPicker";
import {
  updateMyTeamAction,
  createMyPlayerAction,
  updateMyPlayerAction,
  toggleMyPlayerStatusAction,
  toggleMyPlayerFeaturedAction,
  setMyPlayerEfhubCardAction,
  clearMyPlayerEfhubCardAction,
  type FormState,
} from "@/app/admin/(protected)/mi-equipo/actions";
import type { EfhubCardInput } from "@/app/admin/(protected)/jugadores/actions";

type PlayerRow = {
  portrait?: { image: string } | null;
  id: string;
  firstName: string;
  lastName: string | null;
  jerseyNumber: number;
  position: PlayerPosition;
  status: PlayerStatus;
  birthDate: Date | null;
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

function TeamProfileForm({ team }: { team: Team }) {
  const [state, formAction, pending] = useActionState(
    updateMyTeamAction,
    emptyState,
  );

  const [social, setSocial] = useState(false);
  return (
    <form
      onInvalidCapture={(e) =>
        setSocial(!!(e.target as HTMLElement).closest("[data-social]"))
      }
      action={formAction}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <div className="step-row">
        <button
          type="button"
          aria-pressed={!social}
          onClick={() => setSocial(false)}
        >
          1 · Datos
        </button>
        <button
          type="button"
          aria-pressed={social}
          onClick={() => setSocial(true)}
        >
          2 · Redes
        </button>
      </div>
      <div style={{ display: social ? "none" : "contents" }}>
        <div className="sm:col-span-2 flex items-center gap-4">
          {team.logoUrl ? (
            <Image
              src={team.logoUrl}
              alt={team.name}
              width={56}
              height={56}
              unoptimized
              className="rounded-lg object-contain"
            />
          ) : (
            <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[var(--color-gray-100)] text-xs font-bold text-[var(--color-gray-500)]">
              {team.shortName}
            </div>
          )}
          <p className="text-xs text-[var(--color-gray-500)]">
            Logo del equipo — subilo abajo.
          </p>
        </div>
        <div>
          <label className="field-label">Nombre del equipo</label>
          <input
            name="name"
            required
            defaultValue={team.name}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Abreviatura</label>
          <input
            name="shortName"
            required
            maxLength={6}
            defaultValue={team.shortName}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Delegado / contacto</label>
          <input
            name="delegateName"
            defaultValue={team.delegateName ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Teléfono</label>
          <input
            name="delegatePhone"
            defaultValue={team.delegatePhone ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Correo del delegado</label>
          <input
            name="delegateEmail"
            type="email"
            defaultValue={team.delegateEmail ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Gamertag / ID de plataforma</label>
          <input
            name="gamertag"
            placeholder="PSN, Xbox Live, EA ID…"
            defaultValue={team.gamertag ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Cancha / estadio</label>
          <input
            name="homeVenue"
            defaultValue={team.homeVenue ?? ""}
            className="input"
          />
        </div>
        <LogoFileInput />
      </div>
      <div data-social style={{ display: social ? "contents" : "none" }}>
        {" "}
        <div className="sm:col-span-2">
          <p className="field-label mb-2">
            Redes y streaming (opcional, link completo)
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              name="instagramUrl"
              placeholder="Instagram"
              defaultValue={team.instagramUrl ?? ""}
              className="input"
            />
            <input
              name="facebookUrl"
              placeholder="Facebook"
              defaultValue={team.facebookUrl ?? ""}
              className="input"
            />
            <input
              name="youtubeUrl"
              placeholder="YouTube"
              defaultValue={team.youtubeUrl ?? ""}
              className="input"
            />
            <input
              name="twitchUrl"
              placeholder="Twitch"
              defaultValue={team.twitchUrl ?? ""}
              className="input"
            />
            <input
              name="discordUrl"
              placeholder="Discord"
              defaultValue={team.discordUrl ?? ""}
              className="input"
            />
            <input
              name="tiktokUrl"
              placeholder="TikTok"
              defaultValue={team.tiktokUrl ?? ""}
              className="input"
            />
          </div>
        </div>
      </div>{" "}
      {state.error && (
        <p className="field-error sm:col-span-2">{state.error}</p>
      )}
      {state.success && (
        <p className="text-sm font-medium text-[var(--color-green-text)] sm:col-span-2">
          {state.success}
        </p>
      )}
      <div className="sm:col-span-2">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}

function PlayerForm({
  mode,
  player,
  onDone,
}: {
  mode: "create" | "edit";
  player?: PlayerRow;
  onDone: () => void;
}) {
  const action =
    mode === "create" ? createMyPlayerAction : updateMyPlayerAction;
  const [state, formAction, pending] = useActionState(action, emptyState);

  // Nombre, apellido y posición se vuelven controlados para que, al crear
  // un jugador, elegir una carta de eFHUB pueda autocompletarlos.
  const [firstName, setFirstName] = useState(player?.firstName ?? "");
  const [lastName, setLastName] = useState(player?.lastName ?? "");
  const [position, setPosition] = useState<PlayerPosition>(
    player?.position ?? "DELANTERO",
  );

  // Sólo se usa en modo "create": la carta elegida todavía no se puede
  // guardar (no existe el jugador), así que viaja como JSON en un input
  // oculto y createMyPlayerAction la vincula recién al crearlo.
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
            const result = await setMyPlayerEfhubCardAction(player.id, card);
            if (result.error) return result.error;
            setEditCard({
              name: card.name,
              cardImageUrl: card.cardImageUrl,
              overall: card.overall,
              position: card.position,
            });
          }}
          onClear={async () => {
            await clearMyPlayerEfhubCardAction(player.id);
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
              ? "Cargar jugador"
              : "Guardar cambios"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-outline">
          Cancelar
        </button>
      </div>
    </form>
  );
}

export function MyTeamManager({
  team,
  players,
}: {
  team: Team;
  players: PlayerRow[];
}) {
  const tools = useDirectory();
  const [panel, setPanel] = useState<{
    mode: "create" | "edit";
    player?: PlayerRow;
  } | null>(null);
  const filtered = players.filter((p) =>
    tools.accept(
      playerFullName(p) + " " + p.jerseyNumber,
      p.status,
      p.position,
    ),
  );
  const featuredCount = useMemo(
    () => players.filter((p) => p.featuredOnTeamCard).length,
    [players],
  );

  return (
    <div className="flex flex-col gap-6">
      <nav
        aria-label="Gestión de mi equipo"
        className="flex flex-wrap gap-4 text-sm"
      >
        <a href="#datos-del-equipo" className="underline font-semibold">
          Editar datos y escudo
        </a>
        <a href="#jugadores-del-equipo" className="underline font-semibold">
          Agregar jugadores y cartas eFHUB
        </a>
      </nav>
      <div id="datos-del-equipo" className="card p-5">
        <h2 className="section-title mb-4">Datos del equipo y escudo</h2>
        <TeamProfileForm team={team} />
      </div>

      <div id="jugadores-del-equipo" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">Jugadores y cartas eFHUB</h2>
          <button
            className="btn btn-primary"
            onClick={() => setPanel({ mode: "create" })}
          >
            + Nuevo jugador
          </button>
        </div>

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
            team.name,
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
          title={panel?.mode === "create" ? "Cargar jugador" : "Editar jugador"}
        >
          {panel && (
            <PlayerForm
              mode={panel.mode}
              player={panel.player}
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
                    <th>Posición</th>
                    <th>Estado</th>
                    <th className="text-center">Destacado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((p) => (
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
                      <td>{positionLabel(p.position)}</td>
                      <td>
                        <ActiveStatusBadge status={p.status} />
                      </td>
                      <td className="text-center">
                        {(() => {
                          const atLimit =
                            featuredCount >= MAX_FEATURED_PLAYERS_PER_TEAM;
                          const disabled = !p.featuredOnTeamCard && atLimit;
                          return (
                            <form action={toggleMyPlayerFeaturedAction}>
                              <input type="hidden" name="id" value={p.id} />
                              <button
                                type="submit"
                                disabled={disabled}
                                title={
                                  p.featuredOnTeamCard
                                    ? "Quitar de destacados en Equipos"
                                    : disabled
                                      ? `Ya hay ${MAX_FEATURED_PLAYERS_PER_TEAM} jugadores destacados`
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
                          <button
                            className="btn btn-ghost !px-2 !py-1 text-xs"
                            onClick={() =>
                              setPanel({ mode: "edit", player: p })
                            }
                          >
                            Editar
                          </button>
                          <form action={toggleMyPlayerStatusAction}>
                            <input type="hidden" name="id" value={p.id} />
                            <button className="btn btn-ghost !px-2 !py-1 text-xs">
                              {p.status === "ACTIVO" ? "Desactivar" : "Activar"}
                            </button>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

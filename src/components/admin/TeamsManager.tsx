"use client";
import { Directory, useDirectory } from "./Directory";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import type { TeamStatus } from "@prisma/client";
import { ActiveStatusBadge } from "@/components/StatusBadge";
import { LogoFileInput } from "@/components/admin/LogoFileInput";
import { Modal } from "@/components/admin/Modal";
import {
  createTeamAction,
  updateTeamAction,
  toggleTeamStatusAction,
  retireTeamAction,
  reconcileRetiredTeamAction,
  deleteTeamAction,
  type FormState,
} from "@/app/admin/(protected)/equipos/actions";

type TeamRow = {
  id: string;
  name: string;
  shortName: string;
  logoUrl: string | null;
  delegateName: string | null;
  delegatePhone: string | null;
  delegateEmail: string | null;
  homeVenue: string | null;
  instagramUrl: string | null;
  facebookUrl: string | null;
  youtubeUrl: string | null;
  twitchUrl: string | null;
  discordUrl: string | null;
  tiktokUrl: string | null;
  gamertag: string | null;
  status: TeamStatus;
  _count: { players: number; homeMatches: number; awayMatches: number };
};

const emptyState: FormState = {};

function TeamForm({
  mode,
  team,
  onDone,
}: {
  mode: "create" | "edit";
  team?: TeamRow;
  onDone: () => void;
}) {
  const action = mode === "create" ? createTeamAction : updateTeamAction;
  const [state, formAction, pending] = useActionState(action, emptyState);

  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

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
        {mode === "edit" && <input type="hidden" name="id" value={team!.id} />}
        <div>
          <label className="field-label">Nombre</label>
          <input
            name="name"
            required
            defaultValue={team?.name}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Abreviatura</label>
          <input
            name="shortName"
            required
            maxLength={6}
            defaultValue={team?.shortName}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Delegado</label>
          <input
            name="delegateName"
            defaultValue={team?.delegateName ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Teléfono</label>
          <input
            name="delegatePhone"
            defaultValue={team?.delegatePhone ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Correo del delegado</label>
          <input
            name="delegateEmail"
            type="email"
            defaultValue={team?.delegateEmail ?? ""}
            className="input"
          />
        </div>
        <div>
          <label className="field-label">Gamertag / ID de plataforma</label>
          <input
            name="gamertag"
            placeholder="PSN, Xbox Live, EA ID…"
            defaultValue={team?.gamertag ?? ""}
            className="input"
          />
        </div>
        <div className="sm:col-span-2 space-y-2">
          <p className="text-sm text-[var(--color-gray-500)]">
            {team?.logoUrl
              ? "Escudo cargado. Podés reemplazarlo seleccionando otro archivo."
              : "Todavía no se cargó un escudo para este equipo."}
          </p>
          <LogoFileInput />
        </div>
        <div>
          <label className="field-label">Estado</label>
          <select
            name="status"
            required
            defaultValue={team?.status ?? "ACTIVO"}
            className="input"
          >
            <option value="ACTIVO">Activo</option>
            <option value="INACTIVO">Inactivo</option>
            {team?.status === "RETIRADO" && (
              <option value="RETIRADO">Retirado</option>
            )}
          </select>
          {team?.status === "RETIRADO" && (
            <p className="mt-1 text-xs text-[var(--color-gray-500)]">
              Este equipo se retiró de la liga. Para reactivarlo elegí
              &quot;Activo&quot; acá (esto no revierte los 3-0 por abandono que
              ya se cargaron en sus partidos).
            </p>
          )}
        </div>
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
              defaultValue={team?.instagramUrl ?? ""}
              className="input"
            />
            <input
              name="facebookUrl"
              placeholder="Facebook"
              defaultValue={team?.facebookUrl ?? ""}
              className="input"
            />
            <input
              name="youtubeUrl"
              placeholder="YouTube"
              defaultValue={team?.youtubeUrl ?? ""}
              className="input"
            />
            <input
              name="twitchUrl"
              placeholder="Twitch"
              defaultValue={team?.twitchUrl ?? ""}
              className="input"
            />
            <input
              name="discordUrl"
              placeholder="Discord"
              defaultValue={team?.discordUrl ?? ""}
              className="input"
            />
            <input
              name="tiktokUrl"
              placeholder="TikTok"
              defaultValue={team?.tiktokUrl ?? ""}
              className="input"
            />
          </div>
        </div>
      </div>{" "}
      {state.error && (
        <p className="field-error sm:col-span-2">{state.error}</p>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending
            ? "Guardando…"
            : mode === "create"
              ? "Crear equipo"
              : "Guardar cambios"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-outline">
          Cancelar
        </button>
      </div>
    </form>
  );
}

export function TeamsManager({ teams }: { teams: TeamRow[] }) {
  const [cards, showCards] = useState(true);
  const tools = useDirectory();
  const shown = teams.filter((t) =>
    tools.accept([t.name, t.shortName, t.delegateName].join(" "), t.status),
  );
  const [panel, setPanel] = useState<{
    mode: "create" | "edit";
    team?: TeamRow;
  } | null>(null);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <h1 className="text-xl font-extrabold text-[var(--color-navy-900)]">
          Equipos
        </h1>
        <button
          className="btn btn-primary"
          onClick={() => setPanel({ mode: "create" })}
        >
          + Nuevo equipo
        </button>
      </div>

      <Directory
        tools={tools}
        title="Equipos"
        headers={["Equipo", "Sigla", "Delegado", "Jugadores", "Estado"]}
        rows={shown.map((t) => [
          t.name,
          t.shortName,
          t.delegateName || "-",
          t._count.players,
          t.status,
        ])}
      />
      {!!shown.length && (
        <div className="step-row">
          <button
            type="button"
            aria-pressed={cards}
            onClick={() => showCards(true)}
          >
            Tarjetas
          </button>
          <button
            type="button"
            aria-pressed={!cards}
            onClick={() => showCards(false)}
          >
            Tabla y acciones
          </button>
        </div>
      )}
      <Modal
        open={!!panel}
        onClose={() => setPanel(null)}
        title={panel?.mode === "create" ? "Crear equipo" : "Editar equipo"}
      >
        {panel && (
          <TeamForm
            mode={panel.mode}
            team={panel.team}
            onDone={() => setPanel(null)}
          />
        )}
      </Modal>

      <div className="card p-3 sm:p-5">
        {shown.length === 0 ? (
          <p className="empty-state">
            <strong>No hay equipos para mostrar</strong>
          </p>
        ) : cards ? (
          <div className="club-grid">
            {shown.map((t) => (
              <article key={t.id}>
                <span
                  className="club-mark"
                  style={
                    t.logoUrl
                      ? { backgroundImage: "url(" + t.logoUrl + ")" }
                      : {}
                  }
                >
                  {!t.logoUrl && t.shortName}
                </span>
                <div>
                  <h2>{t.name}</h2>
                  <ActiveStatusBadge status={t.status} />
                </div>
                <p>
                  {t._count.players} jugadores ·{" "}
                  {t._count.homeMatches + t._count.awayMatches} partidos
                </p>
                <footer>
                  <button
                    type="button"
                    onClick={() => setPanel({ mode: "edit", team: t })}
                  >
                    Editar
                  </button>
                  <a
                    href={"/admin/jugadores?equipo=" + encodeURIComponent(t.id)}
                  >
                    Plantel ↗
                  </a>
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table club-list">
              <thead>
                <tr>
                  <th>Equipo</th>
                  <th>Escudo</th>
                  <th>Delegado</th>
                  <th>Teléfono</th>
                  <th className="text-center">Jugadores</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((t) => {
                  const hasRelated =
                    t._count.players > 0 ||
                    t._count.homeMatches > 0 ||
                    t._count.awayMatches > 0;
                  return (
                    <tr key={t.id}>
                      <td className="font-semibold text-[var(--color-navy-900)]">
                        {t.name}{" "}
                        <span className="text-[var(--color-gray-500)]">
                          ({t.shortName})
                        </span>
                      </td>
                      <td>
                        <span
                          className="club-mark"
                          style={
                            t.logoUrl
                              ? { backgroundImage: "url(" + t.logoUrl + ")" }
                              : {}
                          }
                        >
                          {!t.logoUrl && t.shortName}
                        </span>
                      </td>
                      <td>{t.delegateName || "—"}</td>
                      <td>{t.delegatePhone || "—"}</td>
                      <td className="text-center">{t._count.players}</td>
                      <td>
                        <ActiveStatusBadge status={t.status} />
                      </td>
                      <td>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            className="btn btn-ghost !px-2 !py-1 text-xs"
                            onClick={() => setPanel({ mode: "edit", team: t })}
                          >
                            Editar datos y escudo
                          </button>
                          <Link
                            href={`/admin/jugadores?equipo=${encodeURIComponent(t.id)}`}
                            className="btn btn-ghost !px-2 !py-1 text-xs"
                          >
                            Gestionar jugadores
                          </Link>
                          {t.status !== "RETIRADO" && (
                            <form
                              action={toggleTeamStatusAction}
                              onSubmit={(e) => {
                                if (
                                  !confirm(
                                    "¿Cambiar el estado de " + t.name + "?",
                                  )
                                )
                                  e.preventDefault();
                              }}
                            >
                              <input type="hidden" name="id" value={t.id} />
                              <button className="btn btn-ghost !px-2 !py-1 text-xs">
                                {t.status === "ACTIVO"
                                  ? "Desactivar"
                                  : "Activar"}
                              </button>
                            </form>
                          )}
                          {t.status !== "RETIRADO" && (
                            <form
                              action={retireTeamAction}
                              onSubmit={(e) => {
                                if (
                                  !confirm(
                                    `¿Retirar a ${t.name} de la liga? Se van a resolver 3-0 en su contra todos sus partidos (jugados o no) por abandono. Esta acción no se puede deshacer.`,
                                  )
                                ) {
                                  e.preventDefault();
                                }
                              }}
                            >
                              <input type="hidden" name="id" value={t.id} />
                              {/* .btn-caution (ámbar), no .btn-danger: afecta toda la
                                  temporada pero no borra nada — .btn-danger queda
                                  reservado para lo irreversible ("Eliminar" abajo),
                                  así hay una señal de color distinta antes de la
                                  acción más grave. */}
                              <button className="btn btn-caution !px-2 !py-1 text-xs">
                                Retirar de la liga
                              </button>
                            </form>
                          )}
                          {t.status === "RETIRADO" && (
                            <form
                              action={reconcileRetiredTeamAction}
                              onSubmit={(e) => {
                                if (
                                  !confirm(
                                    `¿Reconciliar los partidos de ${t.name}? Los pasa a 3-0 walkover por abandono (cuenta como PJ/PG normal) y borra cualquier bonificación de puntos aparte que haya quedado de una versión anterior. Es seguro repetirlo.`,
                                  )
                                ) {
                                  e.preventDefault();
                                }
                              }}
                            >
                              <input type="hidden" name="id" value={t.id} />
                              <button className="btn btn-ghost !px-2 !py-1 text-xs">
                                Reconciliar bonificaciones
                              </button>
                            </form>
                          )}
                          <form
                            action={deleteTeamAction}
                            onSubmit={(e) => {
                              if (hasRelated) {
                                e.preventDefault();
                                alert(
                                  "Este equipo tiene jugadores o partidos asociados: desactivalo en vez de eliminarlo.",
                                );
                                return;
                              }
                              if (
                                !confirm(
                                  `¿Eliminar el equipo ${t.name}? Se conservarán la cuenta del delegado y la inscripción como historial. Durante inscripciones abiertas podrás aprobar su reincorporación desde Inscripciones.`,
                                )
                              )
                                e.preventDefault();
                            }}
                          >
                            <input type="hidden" name="id" value={t.id} />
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

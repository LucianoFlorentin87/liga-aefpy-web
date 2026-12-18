"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import type { MatchStatus } from "@prisma/client";
import { matchStatusLabel, formatDateShort } from "@/lib/format";
import { MatchStatusBadge } from "@/components/StatusBadge";
import {
  createMatchAction,
  updateMatchAction,
  deleteMatchAction,
  deleteMatchesAction,
  updateMatchesStatusAction,
  type FormState,
  type BulkFormState,
} from "@/app/admin/(protected)/partidos/actions";
import { GenerateFixtureForm } from "@/components/admin/GenerateFixtureForm";
import { Modal } from "@/components/admin/Modal";

type MatchRow = {
  id: string;
  matchday: number;
  date: Date;
  time: string;
  venue: string;
  status: MatchStatus;
  notes: string | null;
  homeTeamId: string;
  awayTeamId: string;
  homeTeam: { name: string };
  awayTeam: { name: string };
  _count: { goals: number; cards: number };
};

type TeamOption = { id: string; name: string };

const STATUSES: MatchStatus[] = ["PROGRAMADO", "EN_CURSO", "FINALIZADO", "SUSPENDIDO", "REPROGRAMADO"];
const emptyState: FormState = {};

function toInputDate(date: Date) {
  return new Date(date).toISOString().slice(0, 10);
}

function MatchForm({
  mode,
  match,
  teams,
  onDone,
}: {
  mode: "create" | "edit";
  match?: MatchRow;
  teams: TeamOption[];
  onDone: () => void;
}) {
  const action = mode === "create" ? createMatchAction : updateMatchAction;
  const [state, formAction, pending] = useActionState(action, emptyState);

  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

  return (
    <form action={formAction} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {mode === "edit" && <input type="hidden" name="id" value={match!.id} />}
      <div>
        <label className="field-label">Jornada</label>
        <input name="matchday" type="number" min={1} required defaultValue={match?.matchday ?? 1} className="input" />
      </div>
      <div>
        <label className="field-label">Fecha</label>
        <input name="date" type="date" required defaultValue={match ? toInputDate(match.date) : ""} className="input" />
      </div>
      <div>
        <label className="field-label">Hora</label>
        <input name="time" type="time" required defaultValue={match?.time} className="input" />
      </div>
      <div>
        <label className="field-label">Cancha</label>
        <input name="venue" required defaultValue={match?.venue} className="input" />
      </div>
      <div>
        <label className="field-label">Equipo local</label>
        <select name="homeTeamId" required defaultValue={match?.homeTeamId} className="input">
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
        <label className="field-label">Equipo visitante</label>
        <select name="awayTeamId" required defaultValue={match?.awayTeamId} className="input">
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
        <label className="field-label">Estado</label>
        <select name="status" required defaultValue={match?.status ?? "PROGRAMADO"} className="input">
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {matchStatusLabel(s)}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2 lg:col-span-3">
        <label className="field-label">Observaciones (opcional)</label>
        <textarea name="notes" rows={2} defaultValue={match?.notes ?? ""} className="input" />
      </div>

      {state.error && <p className="field-error sm:col-span-2 lg:col-span-3">{state.error}</p>}

      <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
        <button type="submit" disabled={pending} className="btn btn-primary">
          {pending ? "Guardando…" : mode === "create" ? "Crear partido" : "Guardar cambios"}
        </button>
        <button type="button" onClick={onDone} className="btn btn-outline">
          Cancelar
        </button>
      </div>
    </form>
  );
}

const emptyBulkState: BulkFormState = {};

function BulkActionsBar({ selectedIds, onDone }: { selectedIds: string[]; onDone: () => void }) {
  const [status, setStatus] = useState<MatchStatus>("SUSPENDIDO");
  const [statusState, statusFormAction, statusPending] = useActionState(updateMatchesStatusAction, emptyBulkState);
  const [deleteState, deleteFormAction, deletePending] = useActionState(deleteMatchesAction, emptyBulkState);

  useEffect(() => {
    if (statusState.success) onDone();
  }, [statusState.success, onDone]);
  useEffect(() => {
    if (deleteState.success) onDone();
  }, [deleteState.success, onDone]);

  return (
    <div className="card flex flex-col gap-2 border-[var(--color-navy-700)] bg-[var(--color-navy-100)] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-[var(--color-navy-900)]">
          {selectedIds.length} seleccionado{selectedIds.length === 1 ? "" : "s"}
        </span>

        <form action={statusFormAction} className="flex items-center gap-1.5">
          {selectedIds.map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as MatchStatus)}
            name="status"
            className="input !w-auto !py-1.5 text-sm"
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {matchStatusLabel(s)}
              </option>
            ))}
          </select>
          <button type="submit" disabled={statusPending} className="btn btn-outline !px-2.5 !py-1.5 text-xs">
            {statusPending ? "Aplicando…" : "Cambiar estado"}
          </button>
        </form>

        <form
          action={deleteFormAction}
          onSubmit={(e) => {
            if (!confirm(`¿Eliminar ${selectedIds.length} partido(s)? Los que ya tengan goles o tarjetas cargadas se van a saltear.`)) {
              e.preventDefault();
            }
          }}
        >
          {selectedIds.map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}
          <button type="submit" disabled={deletePending} className="btn btn-danger !px-2.5 !py-1.5 text-xs">
            {deletePending ? "Eliminando…" : "Eliminar seleccionados"}
          </button>
        </form>
      </div>
      {statusState.error && <p className="field-error">{statusState.error}</p>}
      {deleteState.error && <p className="field-error">{deleteState.error}</p>}
    </div>
  );
}

export function MatchesManager({ matches, teams }: { matches: MatchRow[]; teams: TeamOption[] }) {
  const [panel, setPanel] = useState<{ mode: "create" | "edit" | "generate"; match?: MatchRow } | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [jornadaFilter, setJornadaFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<MatchStatus | "">("");

  const jornadas = Array.from(new Set(matches.map((m) => m.matchday))).sort((a, b) => b - a);

  const filteredMatches = matches.filter((m) => {
    if (jornadaFilter && String(m.matchday) !== jornadaFilter) return false;
    if (statusFilter && m.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!m.homeTeam.name.toLowerCase().includes(q) && !m.awayTeam.name.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const hasFilters = search.trim() !== "" || jornadaFilter !== "" || statusFilter !== "";

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    const visibleIds = filteredMatches.map((m) => m.id);
    const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selected.has(id));
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const id of visibleIds) next.delete(id);
      } else {
        for (const id of visibleIds) next.add(id);
      }
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-extrabold text-[var(--color-navy-900)]">Partidos</h1>
        <div className="flex gap-2">
          {matches.length === 0 && (
            <button className="btn btn-navy" onClick={() => setPanel({ mode: "generate" })} disabled={teams.length < 2}>
              Generar fixture automáticamente
            </button>
          )}
          <button className="btn btn-primary" onClick={() => setPanel({ mode: "create" })} disabled={teams.length < 2}>
            + Nuevo partido
          </button>
        </div>
      </div>

      {teams.length < 2 && (
        <p className="admin-notice admin-notice-warning" role="status">
          Necesitás al menos 2 equipos activos para programar un partido.
        </p>
      )}

      <Modal open={panel?.mode === "generate"} onClose={() => setPanel(null)} title="Generar fixture automáticamente">
        <p className="mb-4 text-sm text-[var(--color-gray-500)]">
          Todos contra todos, ida y vuelta (Art. 1 del reglamento) — una jornada nueva por semana.
        </p>
        <GenerateFixtureForm teamCount={teams.length} onDone={() => setPanel(null)} />
      </Modal>

      <Modal
        open={panel?.mode === "create" || panel?.mode === "edit"}
        onClose={() => setPanel(null)}
        title={panel?.mode === "create" ? "Crear partido" : "Editar partido"}
      >
        {(panel?.mode === "create" || panel?.mode === "edit") && (
          <MatchForm mode={panel.mode} match={panel.match} teams={teams} onDone={() => setPanel(null)} />
        )}
      </Modal>

      {selected.size > 0 && (
        <BulkActionsBar selectedIds={Array.from(selected)} onDone={() => setSelected(new Set())} />
      )}

      {matches.length > 0 && (
        <div className="card flex flex-wrap items-end gap-3 p-3 sm:p-4">
          <div className="min-w-[180px] flex-1">
            <label className="field-label">Buscar equipo</label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nombre del equipo…"
              className="input"
            />
          </div>
          <div>
            <label className="field-label">Jornada</label>
            <select value={jornadaFilter} onChange={(e) => setJornadaFilter(e.target.value)} className="input !w-auto">
              <option value="">Todas</option>
              {jornadas.map((j) => (
                <option key={j} value={j}>
                  {j}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Estado</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as MatchStatus | "")}
              className="input !w-auto"
            >
              <option value="">Todos</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {matchStatusLabel(s)}
                </option>
              ))}
            </select>
          </div>
          {hasFilters && (
            <button
              type="button"
              className="btn btn-outline !py-2 text-sm"
              onClick={() => {
                setSearch("");
                setJornadaFilter("");
                setStatusFilter("");
              }}
            >
              Limpiar filtros
            </button>
          )}
          <span className="text-sm text-[var(--color-gray-500)]">
            {filteredMatches.length} de {matches.length} partido{matches.length === 1 ? "" : "s"}
          </span>
        </div>
      )}

      <div className="card p-3 sm:p-5">
        {matches.length === 0 ? (
          <p className="empty-state">
            <strong>Sin datos registrados</strong>
          </p>
        ) : filteredMatches.length === 0 ? (
          <p className="empty-state">
            <strong>Ningún partido coincide con los filtros.</strong>
          </p>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-8">
                    <input
                      type="checkbox"
                      aria-label="Seleccionar todos"
                      checked={filteredMatches.length > 0 && filteredMatches.every((m) => selected.has(m.id))}
                      onChange={toggleAll}
                    />
                  </th>
                  <th>Jornada</th>
                  <th>Fecha</th>
                  <th>Partido</th>
                  <th>Cancha</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredMatches.map((m) => {
                  const hasRelated = m._count.goals > 0 || m._count.cards > 0;
                  return (
                    <tr key={m.id}>
                      <td data-field="Seleccionar">
                        <input
                          type="checkbox"
                          aria-label={`Seleccionar ${m.homeTeam.name} vs ${m.awayTeam.name}`}
                          checked={selected.has(m.id)}
                          onChange={() => toggleOne(m.id)}
                        />
                      </td>
                      <td data-field="Jornada">{m.matchday}</td>
                      <td data-field="Fecha">{formatDateShort(m.date)}</td>
                      <td data-field="Partido" className="font-semibold text-[var(--color-navy-900)]">
                        {m.homeTeam.name} vs {m.awayTeam.name}
                      </td>
                      <td data-field="Cancha">{m.venue}</td>
                      <td data-field="Estado">
                        <MatchStatusBadge status={m.status} />
                      </td>
                      <td data-field="Acciones">
                        <div className="flex flex-wrap gap-1.5">
                          <Link href={`/admin/partidos/${m.id}`} className="btn btn-ghost !px-2 !py-1 text-xs">
                            Ver / cargar resultado
                          </Link>
                          <button className="btn btn-ghost !px-2 !py-1 text-xs" onClick={() => setPanel({ mode: "edit", match: m })}>
                            Editar
                          </button>
                          <form
                            action={deleteMatchAction}
                            onSubmit={(e) => {
                              if (hasRelated) {
                                e.preventDefault();
                                alert("Este partido ya tiene goles o tarjetas cargadas: cambiá el estado en vez de eliminarlo.");
                                return;
                              }
                              if (!confirm("¿Eliminar este partido?")) e.preventDefault();
                            }}
                          >
                            <input type="hidden" name="id" value={m.id} />
                            <button className="btn btn-danger !px-2 !py-1 text-xs">Eliminar</button>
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

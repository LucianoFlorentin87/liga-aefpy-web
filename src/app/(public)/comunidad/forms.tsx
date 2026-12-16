import { canPlay, poolLabel } from "./platforms";
import type { Gamer } from "@prisma/client";
import Link from "next/link";
import { change } from "./actions";
import { platforms } from "./data";
import { Popup } from "./controls";

export function Gate({ id }: { id: string | null }) {
  return (
    <a className="co-btn" href={id ? "#perfil" : "/cuenta/login?comunidad=1"}>
      {id ? "Crear mi perfil" : "Ingresar para jugar"} ↗
    </a>
  );
}
export function Task({
  op,
  target,
  tab,
  label,
}: {
  op: string;
  target: string;
  tab: string;
  label: string;
}) {
  return (
    <form action={change}>
      <input type="hidden" name="tab" value={tab} />
      <input type="hidden" name="target" value={target} />
      <button className="co-mini" name="op" value={op}>
        {label}
      </button>
    </form>
  );
}
export function Publish({
  me,
  id,
  guest,
  cup = false,
}: {
  me: Gamer | null;
  id: string | null;
  guest?: Gamer;
  cup?: boolean;
}) {
  if (!me) return <Gate id={id} />;
  const options = me.platforms.filter(
    (p) => !guest || canPlay(p, guest.platforms),
  );
  if (!options.length) return <small>Sin plataformas compatibles</small>;
  const title = guest
    ? "Invitá a " + guest.alias
    : cup
      ? "Organizá un torneo"
      : "Publicá un amistoso";
  return (
    <Popup
      label={
        guest ? "Invitar ↗" : cup ? "＋ Crear torneo" : "＋ Publicar amistoso"
      }
      title={title}
    >
      <form action={change} className="co-fields">
        <input
          type="hidden"
          name="tab"
          value={guest ? "jugadores" : cup ? "torneos" : "amistosos"}
        />
        <input type="hidden" name="target" value={guest?.id ?? ""} />
        <label>
          Nombre de la {cup ? "competición" : "partida"}
          <input
            name="title"
            required
            minLength={3}
            maxLength={64}
            placeholder={cup ? "Copa de verano" : "Dream Team · 10 minutos"}
          />
        </label>
        <label>
          Tu plataforma
          <select name="platform">
            {options.map((p) => (
              <option key={p} value={p}>{p} · {poolLabel(p)}</option>
            ))}
          </select>
        </label>
        <small>Con juego cruzado activo, PlayStation, Xbox y PC pueden jugar entre sí. Android e iOS juegan en el grupo móvil.</small>
        {cup && (
          <label>
            Cupos, incluido el organizador
            <input
              type="number"
              name="capacity"
              defaultValue={8}
              min={2}
              max={64}
              required
            />
          </label>
        )}
        <small>
          Hora de Paraguay · Duración máxima de {cup ? "30 días" : "24 horas"}
        </small>
        <label>
          Desde
          <input type="datetime-local" name="starts" required />
        </label>
        <label>
          Hasta
          <input type="datetime-local" name="ends" required />
        </label>
        <label>
          Descripción y reglas
          <textarea
            name="rules"
            required
            maxLength={350}
            placeholder="Modo de juego, duración y condiciones"
          />
        </label>
        <button
          className="co-btn"
          name="op"
          value={guest ? "invite" : cup ? "cup" : "friendly"}
        >
          {guest ? "Enviar invitación" : "Publicar"}
        </button>
      </form>
    </Popup>
  );
}
export function Profile({ me }: { me: Gamer | null }) {
  return (
    <form action={change} className="co-fields co-profile">
      <input type="hidden" name="tab" value="perfil" />
      <label>
        Apodo
        <input
          name="alias"
          required
          minLength={2}
          maxLength={24}
          defaultValue={me?.alias}
        />
      </label>
      <label>
        ID de eFootball
        <input
          name="gameId"
          required
          minLength={2}
          maxLength={48}
          defaultValue={me?.gameId}
        />
      </label>
      <label>
        País
        <input
          name="country"
          maxLength={40}
          required
          defaultValue={me?.country ?? "Paraguay"}
        />
      </label>
      <label>
        Ciudad (opcional)
        <input name="city" maxLength={40} defaultValue={me?.city} />
      </label>
      <label>
        División
        <select name="division" defaultValue={me?.division ?? 0}>
          <option value="0">Sin división</option>
          {Array.from({ length: 10 }, (_, i) => (
            <option key={i} value={i + 1}>
              División {i + 1}
            </option>
          ))}
        </select>
      </label>
      <label>
        Horario habitual
        <input
          name="hours"
          required
          maxLength={60}
          placeholder="Lun a vie, 19 a 22 h"
          defaultValue={me?.hours}
        />
      </label>
      <fieldset>
        <legend>Plataformas</legend>
        {platforms.map((p) => (
          <label key={p}>
            <input
              type="checkbox"
              name="platform"
              value={p}
              defaultChecked={me?.platforms.includes(p)}
            />{" "}
            {p}
          </label>
        ))}
      </fieldset>
      <label>
        Foto opcional · JPG, PNG o WebP hasta 900 KB
        <input
          type="file"
          accept="image/png,image/jpeg,image/webp"
          name="photo"
        />
      </label>
      {me?.photo && (
        <label>
          <input type="checkbox" name="remove" /> Quitar foto
        </label>
      )}
      <label>
        <input
          type="checkbox"
          name="available"
          defaultChecked={
            !!me?.availableUntil && me.availableUntil > new Date()
          }
        />{" "}
        Disponible para jugar durante 2 horas
      </label>
      <small>
        Tu perfil será público. Solo quienes inicien sesión podrán ver tu ID.
        Evitá publicar datos personales.
      </small>
      <button className="co-btn" name="op" value="profile">
        Guardar perfil
      </button>
    </form>
  );
}
export function Login() {
  return (
    <div className="co-row">
      <Link href="/cuenta/login?comunidad=1" className="co-btn">
        Ingresar ↗
      </Link>
      <Link href="/cuenta/registro?comunidad=1">Crear cuenta de hincha</Link>
    </div>
  );
}

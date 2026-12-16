import { canPlay, poolLabel, supportedDevices } from "./platforms";
import type { Gamer } from "@prisma/client";
import Link from "next/link";
import { change } from "./actions";
import { ProfileEditor } from "./ProfileEditor";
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
  const options = supportedDevices(me.platforms).filter(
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
        <small>Con juego cruzado activo, PlayStation, Xbox y PC pueden jugar entre sí.</small>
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
  const info = me && {
    alias: me.alias, gameId: me.gameId, country: me.country, city: me.city,
    hours: me.hours, division: me.division, platforms: me.platforms, photo: me.photo,
  };
  return <ProfileEditor me={info} initialAvailable={!!me?.availableUntil && me.availableUntil > new Date()} />;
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

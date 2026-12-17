import { canPlay, supportedDevices } from "./platforms";
import type { Gamer } from "@prisma/client";
import Link from "next/link";
import { change } from "./actions";
import { ProfileEditor } from "./ProfileEditor";
import { MeetupEditor } from "./MeetupEditor";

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
  return <MeetupEditor host={me.alias} options={options} cup={cup}
    guest={guest ? { id:guest.id, alias:guest.alias } : undefined} />;
}
export function Profile({ me }: { me: Gamer | null }) {
  const info = me && {
    favoriteTeam:me.favoriteTeam,formation:me.formation,playStyle:me.playStyle,bio:me.bio,banner:me.banner,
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

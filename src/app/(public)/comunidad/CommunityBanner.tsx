import Link from "next/link";
import Image from "next/image";
import { FaArrowRight, FaFutbol, FaGamepad, FaTrophy, FaUserGroup, FaXbox, FaPlaystation, FaDesktop, FaAndroid, FaApple } from "react-icons/fa6";
import type { IconType } from "react-icons";
import { compatible, poolLabel } from "./platforms";

const devices: Record<string, IconType> = {
  PlayStation: FaPlaystation, Xbox: FaXbox, PC: FaDesktop, Android: FaAndroid, iOS: FaApple,
};
type Player = { alias: string; platforms: string[]; photo: string | null };
type Game = { title: string; date: string; platform: string; joined: number; capacity: number };
type Props = { players: Player[]; matches: Game[]; cups: Game[] };

function Devices({ names }: {names: string[]}) {
  return <span className="play-devices" title={names.join(", ")}>
    {names.map(name => {
      const Icon = devices[name] ?? FaGamepad;
      return <Icon key={name} aria-label={name} role="img" />;
    })}
  </span>;
}

function GameList({ games, cup = false }: {games: Game[]; cup?: boolean}) {
  return <ul>{games.map((game, index) => (
    <li className="play-game" key={index}>
      <div><b>{game.title}</b><Devices names={compatible(game.platform)} /></div>
      <div><span>{game.date}</span><span>{cup ? game.joined + " / " + game.capacity + " cupos" : poolLabel(game.platform)}</span></div>
      {cup && <progress aria-label={"Cupos ocupados de " + game.title} value={game.joined} max={game.capacity}/>}
    </li>
  ))}</ul>;
}

export function CommunityBanner({ players, matches, cups }: Props) {
  const panels = [
    { anchor: "jugadores", title: "Jugadores disponibles", icon: FaUserGroup,
      content: players.length ? <ul>{players.map(player => (
        <li key={player.alias} className="play-gamer">
          <span className="play-avatar">{player.photo ?
            <Image src={player.photo} unoptimized width={42} height={42} alt=""/> :
            Array.from(player.alias).slice(0,2).join("").toUpperCase()}</span>
          <div><b>{player.alias}</b><span>{player.platforms.join(" · ")}</span></div>
          <Devices names={player.platforms} />
        </li>
      ))}</ul> : <p>Creá tu perfil y compartí tu ID de eFootball.</p> },
    { anchor: "amistosos", title: "Amistosos abiertos", icon: FaFutbol,
      content: matches.length ? <GameList games={matches}/> : <p>Proponé un horario y encontrá rival.</p> },
    { anchor: "torneos", title: "Torneos", icon: FaTrophy,
      content: cups.length ? <GameList games={cups} cup/> : <p>Organizá tu propia copa e invitá a tus amigos.</p> },
  ];
  return (
    <section className="play-band" aria-labelledby="play-title">
      <div className="container-page">
        <div className="play-intro">
          <div className="play-art" aria-hidden="true"><FaGamepad /></div>
          <p>Comunidad AEFPY</p>
          <h2 id="play-title">¿Jugamos?</h2>
          <Link href="/comunidad">Explorar comunidad <FaArrowRight aria-hidden="true" /></Link>
        </div>
        <div className="play-links">
          {panels.map(({ anchor, title, icon: Icon, content }) => (
            <Link key={anchor} href={"/comunidad#" + anchor}>
              <Icon aria-hidden="true" />
              <h3>{title}</h3>
              <FaArrowRight aria-hidden="true" />
              {content}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

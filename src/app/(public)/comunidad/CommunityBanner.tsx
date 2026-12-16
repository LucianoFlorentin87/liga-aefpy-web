import Link from "next/link";
import { FaArrowRight, FaFutbol, FaGamepad, FaTrophy, FaUserGroup } from "react-icons/fa6";

type Props = { players: string[]; matches: string[]; cups: string[] };

export function CommunityBanner({ players, matches, cups }: Props) {
  const panels = [
    { anchor: "jugadores", title: "Jugadores disponibles", icon: FaUserGroup,
      items: players, prompt: "Creá tu perfil y compartí tu ID de eFootball." },
    { anchor: "amistosos", title: "Amistosos abiertos", icon: FaFutbol,
      items: matches, prompt: "Proponé un horario y encontrá rival." },
    { anchor: "torneos", title: "Torneos", icon: FaTrophy,
      items: cups, prompt: "Organizá tu propia copa e invitá a tus amigos." },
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
          {panels.map(({ anchor, title, icon: Icon, items, prompt }) => (
            <Link key={anchor} href={"/comunidad#" + anchor}>
              <Icon aria-hidden="true" />
              <div>
                <h3>{title}</h3>
                {items.length ? (
                  <ul>{items.map((line, index) => <li key={index}>{line}</li>)}</ul>
                ) : <p>{prompt}</p>}
              </div>
              <FaArrowRight aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

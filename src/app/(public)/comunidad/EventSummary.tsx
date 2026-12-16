import Image from "next/image";
import type { Gamer, Meetup } from "@prisma/client";
import { FaCalendarDays, FaDesktop, FaPlaystation, FaTrophy, FaUserPlus, FaXbox } from "react-icons/fa6";
import { Copy, Countdown } from "./controls";
import { when } from "./data";
import { supportedDevices } from "./platforms";
import "./events.css";

type Player = Pick<Gamer, "alias" | "gameId" | "platforms" | "photo">;
type Match = Meetup & { host: {alias:string}; entries: { gamerId:string; gamer:Player }[] };
const icons: Record<string, typeof FaXbox> = {PlayStation:FaPlaystation, Xbox:FaXbox, PC:FaDesktop};

function Avatar({player}:{player?:Player}) {
  return <span className="ev-avatar" title={player?.alias}>
    {player?.photo ? <Image unoptimized src={player.photo} width={64} height={64} alt=""/> :
      player ? Array.from(player.alias).slice(0,2).join("").toUpperCase() : <FaUserPlus/>}
  </span>;
}

function Devices({names}:{names:string[]}) {
  return <span className="ev-devices">{supportedDevices(names).map(name=>{
    const Icon=icons[name];
    return <span key={name} title={name}><Icon aria-label={name}/></span>
  })}</span>
}

export function EventSummary({event:e,viewer,now}:{event:Match;viewer:string|null;now:Date}) {
  const host=e.entries.find(a=>a.gamerId===e.hostId);
  const others=e.entries.filter(a=>a.gamerId!==e.hostId);
  const roster=host?[host,...others]:others;
  const member=roster.some(a=>a.gamerId===viewer);
  const rival=member && roster.find(a=>a.gamerId!==viewer);
  const free=e.capacity-roster.length;
  const ended=e.ends<=now || !!e.champion, live=!ended && e.starts<=now;
  const status=ended?"Finalizado":live?"En curso":!free?"Completo":e.guestId?"Privado":"Inscripción abierta";
  const tone=!free?"full":free<=e.capacity/4?"last":"open";
  return <>
    <div className="ev-top">
      <b className={ended?"done":live?"live":free?"open":"full"}>{status}</b>
      {!ended && !live && <span><Countdown start={+e.starts} initial={+now}/></span>}
      {live && <span>Hasta {when(e.ends)}</span>}
    </div>
    <div className="ev-heading">
      <h3>{e.title}</h3>
      <small><Devices names={[e.platform]}/> {e.guestId?"Invitación privada · ":""}Organiza {e.host.alias}</small>
    </div>
    {e.tournament ? <>
      <div className="ev-cup">
        <div className="ev-stack">
          {roster.slice(0,5).map(a=><Avatar key={a.gamerId} player={a.gamer}/>)}
          {roster.length>5 && <span>+{roster.length-5}</span>}
        </div>
        <FaTrophy/>
      </div>
      <div className={"ev-meter "+tone}>
        <div><b>{roster.length} de {e.capacity}</b><span>{free===0?"Sin cupos":free===1?"Último cupo":free+" cupos libres"}</span></div>
        <progress aria-label="Cupos ocupados" value={roster.length} max={e.capacity}/>
      </div>
    </> : <div className="ev-duel">
      {[host,others[0]].map((a,i)=><div key={i}>
        <Avatar player={a?.gamer}/>
        <b>{a?.gamer.alias??(e.guestId?"Invitado":"Buscando rival")}</b>
        {a?<Devices names={i?a.gamer.platforms:[e.platform]}/>:<small>{e.guestId?"Pendiente":"Cupo libre"}</small>}
      </div>)}
      <strong>VS</strong>
    </div>}
    <p className="ev-date"><FaCalendarDays/> {when(e.starts)} – {when(e.ends)}</p>
    <p>{e.rules}</p>
    {member && e.tournament && <details className="ev-list">
      <summary>Participantes ({roster.length})</summary>
      {roster.map(a=><div className="ev-entry" key={a.gamerId}>
        <Avatar player={a.gamer}/>
        <div><b>{a.gamer.alias}</b> <Devices names={a.gamerId===e.hostId?[e.platform]:a.gamer.platforms}/>
          {a.gamerId!==viewer&&<small>{a.gamer.gameId}</small>}
        </div>
        {a.gamerId!==viewer&&<Copy compact code={a.gamer.gameId}/>}
      </div>)}
    </details>}
    {!e.tournament && rival && <div className="ev-entry">
      <div><small>ID del rival</small><b>{rival.gamer.gameId}</b></div>
      <Copy compact code={rival.gamer.gameId}/>
    </div>}
  </>;
}

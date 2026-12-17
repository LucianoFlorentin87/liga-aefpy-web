"use client";
import { useEffect, useRef, useState } from "react";
import {
  FaBell,
  FaComments,
  FaFutbol,
  FaGamepad,
  FaPaperPlane,
  FaTrophy,
  FaUser,
  FaXmark,
} from "react-icons/fa6";
import { acknowledge, conversation, pulse } from "./social-actions";
import {roomUpdate} from "./results";
import {Copy,Countdown} from "./controls";
import {FaRankingStar} from "react-icons/fa6";

const tabs = [
  ["jugadores", "Jugadores", FaGamepad],
  ["amistosos", "Amistosos", FaFutbol],
  ["torneos", "Torneos", FaTrophy],
  ["ranking","Ranking",FaRankingStar],
  ["perfil", "Mi perfil", FaUser],
] as const;
type Alert = { key: string; title: string; detail: string; unread: boolean };

export function Hub({ signed, alerts }: { signed: boolean; alerts: Alert[] }) {
  const [tab, setTab] = useState("jugadores");
  const [read, setRead] = useState<string[]>([]);
  const bell = useRef<HTMLDialogElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const unread = alerts.filter((a) => a.unread && !read.includes(a.key));
  useEffect(() => {
    const header = document.querySelector(".league-header");
    if (!header) return;
    const observer = new ResizeObserver(() => {
      bar.current?.style.setProperty(
        "top",
        header.getBoundingClientRect().height + "px",
      );
    });
    observer.observe(header);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    function sync() {
      const hash = location.hash.slice(1);
      const selected = tabs.find((t) => t[0] === hash)?.[0];
      setTab(selected ?? "jugadores");
      if (selected)
        requestAnimationFrame(() =>
          document.getElementById(selected)?.scrollIntoView({ block: "start" }),
        );
    }
    sync();
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);
  useEffect(() => {
    if (!signed) return;
    const update = () => {
      if (!document.hidden) void pulse().catch(() => {});
    };
    update();
    const timer = setInterval(update, 60000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [signed]);
  return (
    <div className="hub" data-current={tab} ref={bar}>
      <nav aria-label="Secciones de Comunidad">
        {tabs.map(([key, label, Icon]) => (
          <a
            key={key}
            href={"#" + key}
            aria-current={key === tab ? "page" : undefined}
            onClick={() => setTab(key)}
          >
            <Icon />
            {label}
          </a>
        ))}
        {signed && (
          <button
            aria-label={"Notificaciones, " + unread.length + " nuevas"}
            onClick={() => bell.current?.showModal()}
          >
            <FaBell />
            {unread.length > 0 && <b>{unread.length}</b>}
          </button>
        )}
      </nav>
      <dialog
        ref={bell}
        className="co-dialog inbox"
        aria-label="Notificaciones"
      >
        <button
          className="co-close"
          aria-label="Cerrar"
          onClick={() => bell.current?.close()}
        >
          <FaXmark />
        </button>
        <h3>Notificaciones</h3>
        {!alerts.length && (
          <p>Acá vas a recibir invitaciones y avisos de tus partidas.</p>
        )}
        {alerts.map((a) => (
          <a
            key={a.key}
            className={unread.includes(a) ? "fresh" : ""}
            href="#perfil"
            onClick={() => {
              bell.current?.close();
              setTab("perfil");
            }}
          >
            <b>{a.title}</b>
            <span>{a.detail}</span>
          </a>
        ))}
        {!!unread.length && (
          <button
            className="co-btn"
            onClick={async () => {
              const keys = unread.map((a) => a.key);
              await acknowledge(keys);
              setRead((old) => [...old, ...keys]);
            }}
          >
            Marcar como leídas
          </button>
        )}
      </dialog>
    </div>
  );
}

type Messages = NonNullable<Awaited<ReturnType<typeof conversation>>>["items"];
export function Chat({ match, rival,alias,start,now,children }: { match: string; rival: string;alias:string;start:number;now:number;children?:React.ReactNode }) {
  const [room,setRoom]=useState<NonNullable<Awaited<ReturnType<typeof conversation>>>["room"]>(null);
  async function updateRoom(code:string|null){
    try{
      if(!await roomUpdate(match,code)){setError("No se pudo actualizar la sala.");return}
      const result=await conversation(match);
      setRoom(result?.room??null);setError("");
    }catch{setError("Volvé a intentarlo.")}
  }
  const ref = useRef<HTMLDialogElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Messages>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  useEffect(() => {
    if (!open) return;
    let active = true;
    async function poll() {
      if (document.hidden) return;
      try {
        const result = await conversation(match);
        if (!active) return;
        if (!result) {
          setItems([]);
          setError("El chat ya no está disponible.");
          return;
        }
        setItems(result.items);
        setRoom(result.room);
      } catch {
        if (active) setError("No se pudo actualizar el chat.");
      }
    }
    void poll();
    const timer = setInterval(poll, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [open, match]);
  const last = items.at(-1)?.id;
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [last]);
  return (
    <>
      <button
        className="co-mini chat-open"
        onClick={() => {
          setOpen(true);
          ref.current?.showModal();
        }}
      >
        <FaComments /> Entrar a la sala
      </button>
      <dialog
        className="co-dialog social-chat"
        aria-label="Sala privada"
        ref={ref}
        onClose={() => {
          setOpen(false);
          setItems([]);
          setError("");
        }}
      >
        <button
          className="co-close"
          aria-label="Cerrar"
          onClick={() => ref.current?.close()}
        >
          <FaXmark />
        </button>
        <strong>Sala privada · <Countdown start={start} initial={now}/></strong>
        <div className="room-duel"><div>{alias}<small>{room?.ready?"● Listo":"En espera"}</small></div><b>VS</b><div>{rival}<small>{room?.rivalReady?"● Listo":"En espera"}</small></div></div>
        {room&&<div className="room-line">
          {room.code?<Copy code={room.code}/>:<span>Sin código de sala</span>}
          <button className="co-mini" aria-pressed={room.ready} onClick={()=>updateRoom(null)}>{room.ready?"✓ Listo":"Estoy listo"}</button>
        </div>}
        {room?.canShare&&<details><summary>{room.code?"Cambiar código":"Creé la sala en eFootball · Agregar código"}</summary>
          <form onSubmit={e=>{e.preventDefault();void updateRoom(String(new FormData(e.currentTarget).get("code")).trim())}}>
            <input name="code" aria-label="Código de sala" required minLength={3} maxLength={20} placeholder="Código de eFootball"/>
            <button className="co-mini">Compartir</button></form></details>}
        <strong>Chat privado</strong>
        <div ref={log} role="log">
          {!items.length && (
            <p>Coordiná la hora y el código de sala con tu rival.</p>
          )}
          {items.map((m) => (
            <div key={m.id} className={m.mine ? "mine" : ""}>
              <b>
                {m.mine ? "Vos" : m.alias} · {m.time}
              </b>
              {m.body}
            </div>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy || !draft.trim()) return;
            setBusy(true);
            try {
              const result = await conversation(match, draft);
              if (!result || result.limited) {
                setError(
                  result
                    ? "Esperá un minuto para enviar más mensajes."
                    : "Chat no disponible.",
                );
                return;
              }
              setItems(result.items);
              setDraft("");
              setError("");
            } catch {
              setError("No se pudo enviar. Intentá de nuevo.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            aria-label="Mensaje"
            placeholder="Escribí un mensaje"
            value={draft}
            maxLength={500}
            disabled={busy}
            onChange={(e) => setDraft(e.target.value)}
          />
          <button
            aria-label="Enviar mensaje"
            className="co-mini"
            disabled={busy || !draft.trim()}
          >
            <FaPaperPlane />
          </button>
        </form>
        {children}
      </dialog>
    </>
  );
}

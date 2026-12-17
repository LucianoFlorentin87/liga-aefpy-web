"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { FaArrowRight, FaCalendarDays, FaDesktop, FaFutbol, FaPlaystation, FaShuffle, FaTrophy, FaUsers, FaXbox } from "react-icons/fa6";
import { Popup } from "./controls";
import { change } from "./actions";
import "./meetup.css";
import { formats } from "./bracket";

const icons: Record<string, typeof FaXbox> = { PlayStation: FaPlaystation, Xbox: FaXbox, PC: FaDesktop };

// Arithmetic on Paraguay wall-clock values, independent of the browser time zone.
function shift(value: string, minutes: number) {
  if (!value) return "";
  return new Date(Date.parse(value + "Z") + minutes * 60000).toISOString().slice(0,16);
}
function pretty(value: string) {
  return value ? value.slice(8,10)+"/"+value.slice(5,7)+" · "+value.slice(11) : "Por definir";
}
function Submit({label}:{label:string}) {
  const {pending}=useFormStatus();
  return <button className="co-btn" disabled={pending}>{pending?"Enviando…":label} <FaArrowRight/></button>;
}

export function MeetupEditor({host, options, cup, guest}:{
  host:string; options:string[]; cup:boolean; guest?:{id:string;alias:string};
}) {
  const [name,setName]=useState("");
  const [platform,setPlatform]=useState(options[0]);
  const [capacity,setCapacity]=useState("8");
  const [custom,setCustom]=useState(false);
  const [starts,setStarts]=useState("");
  const [ends,setEnds]=useState("");
  const [rules,setRules]=useState("");
  const [format,setFormat]=useState(formats[0]);
  const [prize,setPrize]=useState("");
  const title=guest?"Invitá a "+guest.alias:cup?"Organizá un torneo":"Publicá un amistoso";
  const label=guest?"Invitar ↗":cup?"＋ Crear torneo":"＋ Publicar amistoso";
  const maxMinutes=(cup?30:1)*1440;
  const last=shift(starts,maxMinutes);
  const Icon=cup?FaTrophy:FaFutbol;
  const Device=icons[platform];
  const example=cup?"Copa de verano":"Duelo nocturno";
  return <Popup label={label} title={title} customHeader>
    <header className="meet-head">
      <Icon/><div><strong>Comunidad / AEFPY</strong><h3>{title}</h3></div>
    </header>
    <form action={change} className="meet-form">
      <input type="hidden" name="tab" value={guest?"jugadores":cup?"torneos":"amistosos"}/>
      <input type="hidden" name="target" value={guest?.id??""}/>
      <input type="hidden" name="op" value={guest?"invite":cup?"cup":"friendly"}/>
      <div className="meet-inputs co-fields">
        <label>Nombre de la {cup?"competición":"partida"}
          <input name="title" required minLength={3} maxLength={64} placeholder={example} value={name} onChange={e=>setName(e.target.value)}/>
        </label>
        <fieldset><legend>Tu plataforma</legend>
          <div className="meet-options">{options.map(p=>{
            const Mark=icons[p];
            return <label key={p}><input type="radio" name="platform" value={p} checked={platform===p} onChange={()=>setPlatform(p)}/><Mark/> {p}</label>
          })}</div>
        </fieldset>
        <div className="meet-cross"><FaShuffle/><span><b>Juego cruzado</b> · Activá esta opción en eFootball para jugar entre PlayStation, Xbox y PC.</span></div>
        {!cup&&<label>Código de sala de eFootball (opcional)
          <input name="roomCode" autoComplete="off" minLength={3} maxLength={20} pattern="[A-Za-z0-9\-]{3,20}" placeholder="Ej. 001234"/>
          <small>Si creaste la sala en el juego, pegá el código acá. Solo lo verá tu rival al unirse. También pueden cargarlo después en el chat privado.</small>
        </label>}
        {cup&&<>
          <label>Formato<select name="format" value={format} onChange={e=>setFormat(e.target.value)}>
            {formats.map(f=><option key={f}>{f}</option>)}
          </select></label>
          <label>Premio opcional<input name="prize" maxLength={90} value={prize} onChange={e=>setPrize(e.target.value)} placeholder="Ej. Camiseta de la liga"/></label>
          <label>Portada opcional · JPG, PNG o WebP de menos de 900 KB
            <input name="cover" type="file" accept="image/png,image/jpeg,image/webp"/>
          </label>
        </>}
        {cup&&<fieldset><legend>Cupos <small>incluido el organizador</small></legend>
          <div className="meet-options meet-seats">
            {[4,8,16,32,64].map(n=><button type="button" key={n} aria-pressed={!custom&&capacity===String(n)} onClick={()=>{setCustom(false);setCapacity(String(n))}}>{n}</button>)}
            <input type="hidden" name="capacity" value={capacity}/>
            <input type="number" placeholder="Otro" aria-label="Cantidad de cupos de 2 a 64" required={custom} min={2} max={64} value={custom?capacity:""} onChange={e=>{setCustom(true);setCapacity(e.target.value)}}/>
          </div>
        </fieldset>}
        <fieldset><legend>Fecha y hora <small>Paraguay · Máx. {cup?"30 días":"24 h"}</small></legend>
          <div className="meet-times">
            <label>Desde<input type="datetime-local" name="starts" required value={starts}
              onFocus={e=>{e.currentTarget.min=new Date(Date.now()-3*3600000).toISOString().slice(0,16)}}
              onChange={e=>{
                const v=e.target.value;
                setStarts(v);
                if(!v||!ends||ends<=v||ends>shift(v,maxMinutes))setEnds(shift(v,cup?180:60));
              }}/></label>
            <label>Hasta<input type="datetime-local" name="ends" required min={shift(starts,1)} max={last} value={ends} onChange={e=>setEnds(e.target.value)}/></label>
          </div>
          {starts&&ends&&(ends<=starts||ends>last)&&<small role="alert">Revisá la hora de cierre y la duración máxima.</small>}
        </fieldset>
        <label>Descripción y reglas
          <textarea name="rules" required maxLength={350} rows={2} placeholder="Modo de juego, duración y condiciones" value={rules} onChange={e=>setRules(e.target.value)}/>
        </label>
      </div>
      <div className="meet-side">
        <aside>
          <strong>Vista previa</strong>
          <h3>{name.trim()||(cup?"Tu torneo":"Tu amistoso")}</h3>
          <p>{guest?"Rival: "+guest.alias:"Organiza "+host}</p>
          {cup&&<p>{format}{prize&&" · "+prize}</p>}
          <div className="meet-tags"><span><Device/> {platform}</span><span><FaUsers/> {cup?(capacity||"–")+" cupos":"1 vs. 1"}</span></div>
          <p><FaCalendarDays/> {pretty(starts)}{ends&&" → "+pretty(ends)}</p>
          {rules&&<p className="meet-rules">{rules}</p>}
        </aside>
        <Submit label={guest?"Enviar invitación":cup?"Publicar torneo":"Publicar amistoso"}/>
      </div>
    </form>
  </Popup>
}

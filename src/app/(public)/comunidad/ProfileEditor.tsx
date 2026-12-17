"use client";

import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { FaCamera, FaCheck, FaClock, FaDesktop, FaLocationDot, FaPlaystation, FaTrophy, FaXbox } from "react-icons/fa6";
import type { Gamer } from "@prisma/client";
import { platforms, supportedDevices } from "./platforms";
import { change } from "./actions";
import "./profile.css";

const icons: Record<string, typeof FaXbox> = {PlayStation: FaPlaystation, Xbox: FaXbox, PC: FaDesktop};
const fields = [
  ["alias","Apodo",24,"Tu apodo"],
  ["gameId","ID de eFootball",48,"Tu ID en el juego"],
  ["country","País",40,"País"],
  ["city","Ciudad (opcional)",40,"Ciudad"],
  ["hours","Horario habitual",60,"Lun a vie, 19 a 22 h"]
] as const;

function Save(){
  const {pending}=useFormStatus();
  return <button type="submit" className="co-btn gp-save" disabled={pending}><FaCheck/> {pending?"Guardando…":"Guardar perfil"}</button>
}

type Info=Pick<Gamer,"alias"|"gameId"|"country"|"city"|"hours"|"division"|"photo"|"platforms"|"favoriteTeam"|"formation"|"playStyle"|"bio"|"banner">;
export function ProfileEditor({me, initialAvailable}:{me:Info|null;initialAvailable:boolean}){
  const [data,setData]=useState({alias:me?.alias??"",gameId:me?.gameId??"",country:me?.country??"Paraguay",city:me?.city??"",hours:me?.hours??""});
  const [division,setDivision]=useState(me?.division??0);
  const [devices,setDevices]=useState(supportedDevices(me?.platforms??[]));
  const [available,setAvailable]=useState(initialAvailable);
  const [photo,setPhoto]=useState(me?.photo??"");
  const [error,setError]=useState("");
  const file=useRef<HTMLInputElement>(null);
  useEffect(()=>()=>{if(photo.startsWith("blob:")) URL.revokeObjectURL(photo)},[photo]);
  const name=data.alias.trim()||"Tu apodo";
  return <form action={change} className="gp" onSubmit={e=>{
    if(!devices.length){e.preventDefault();e.currentTarget.querySelector<HTMLInputElement>('[name=platform]')?.focus()}
  }}>
    <input type="hidden" name="tab" value="perfil"/>
    <input type="hidden" name="op" value="profile"/>
    {me?.photo&&!photo&&<input type="hidden" name="remove" value="1"/>}
    <aside className="gp-side">
      <div className="gp-card" style={me?.banner?{backgroundImage:"linear-gradient(#00006c88,#000077),url("+me.banner+")",backgroundSize:"cover"}:undefined}>
        <div className="gp-top"><strong>Vista previa</strong><span><FaTrophy/> {division?"Div. "+division:"Sin división"}</span></div>
        <div className="gp-avatar" style={photo?{backgroundImage:'url("'+photo+'")'}:{}}>{!photo&&name.slice(0,2).toUpperCase()}</div>
        <h3>{name}</h3>
        <div className="gp-id">{data.gameId||"ID de eFootball"}</div>
        <div className="gp-badges">{devices.map(d=>{const Icon=icons[d];return <span key={d}><Icon/> {d}</span>})}</div>
        <div className="gp-info">
          <p><FaLocationDot/> {[data.city,data.country].filter(Boolean).join(", ")||"Tu ubicación"}</p>
          <p><FaClock/> {data.hours||"Tu horario habitual"}</p>
        </div>
        <b className={available?"gp-live":""}>● {available?"Disponible para jugar":"Sin disponibilidad"}</b>
      </div>
      <div className="gp-photo">
        <label><FaCamera/> {photo?"Cambiar foto":"Subir foto"}
          <input type="file" name="photo" ref={file} accept="image/jpeg,image/png,image/webp" onChange={e=>{
            const f=e.target.files?.[0];
            if(!f)return;
            if(f.size>=900000||!f.size||!["image/jpeg","image/png","image/webp"].includes(f.type)){
              e.target.value="";setError("Elegí un JPG, PNG o WebP de menos de 900 KB.");return;
            }
            setError("");setPhoto(URL.createObjectURL(f))
          }}/>
        </label>
        {photo&&<button type="button" onClick={()=>{if(file.current)file.current.value="";setPhoto("");setError("")}}>Quitar foto</button>}
      </div>
      {error?<p role="alert">{error}</p>:<small>JPG, PNG o WebP · Menos de 900 KB</small>}
    </aside>
    <div className="gp-fields co-fields">
      {fields.map(([key,label,max,placeholder])=><label key={key}>{label}
        <input name={key} required={key!=="city"} minLength={key==="alias"||key==="gameId"?2:undefined} maxLength={max} placeholder={placeholder} value={data[key]} onChange={e=>setData({...data,[key]:e.target.value})}/>
      </label>)}
      <fieldset>
        <legend>División</legend>
        <div className="gp-choices gp-ranks">
          {Array.from({length:11},(_,n)=><label key={n}><input type="radio" name="division" aria-label={n?"División "+n:"Sin división"} value={n} checked={division===n} onChange={()=>setDivision(n)}/>{n||"Sin división"}</label>)}
        </div>
      </fieldset>
      <fieldset>
        <legend>Plataformas</legend>
        <div className="gp-choices">{platforms.map(d=>{
          const Icon=icons[d];
          return <label key={d}><input type="checkbox" name="platform" value={d} checked={devices.includes(d)} onChange={e=>setDevices(e.target.checked?supportedDevices([...devices,d]):devices.filter(x=>x!==d))}/><Icon/> {d}</label>
        })}</div>
        {!devices.length&&<small>Elegí al menos una plataforma.</small>}
      </fieldset>
      <label className="gp-switch"><input type="checkbox" role="switch" name="available" checked={available} onChange={e=>setAvailable(e.target.checked)}/><span/>Disponible por 2 horas</label>
      <small>Tu perfil será público. Solo quienes inicien sesión podrán ver tu ID. Evitá publicar datos personales.</small>
      <details className="custom-gamer" open><summary>Personalizá tu perfil</summary>
        <label>Equipo favorito<input name="favoriteTeam" defaultValue={me?.favoriteTeam} maxLength={45}/></label>
        <label>Formación preferida<input name="formation" defaultValue={me?.formation} maxLength={20} placeholder="4-3-3"/></label>
        <label>Estilo de juego<input name="playStyle" defaultValue={me?.playStyle} maxLength={50} placeholder="Posesión"/></label>
        <label>Biografía<textarea name="bio" defaultValue={me?.bio} maxLength={180}/></label>
        <label>Portada · JPG, PNG o WebP de menos de 900 KB<input type="file" name="banner" accept="image/png,image/jpeg,image/webp"/></label>
        {me?.banner&&<label><input name="removeBanner" type="checkbox"/> Quitar portada</label>}
      </details>
      <Save/>
    </div>
  </form>
}

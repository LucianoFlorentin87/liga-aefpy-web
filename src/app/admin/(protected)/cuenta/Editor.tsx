"use client";
import {
  useActionState,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { FaIdCard, FaCamera } from "react-icons/fa6";
import { PasswordInput } from "@/components/PasswordInput";
import { saveProfile, closeOthers } from "./actions";
type Info = {
  firstName: string;
  lastName: string;
  username: string;
  role: string;
  team?: string;
  created: string;
  login: string;
  email: string;
  avatar?: string | null;
  city: string;
  phone: string;
  bio: string;
};
export function Editor({
  info,
  children,
}: {
  info: Info;
  children: ReactNode;
}) {
  const [fields, setFields] = useState(info);
  const [preview, setPreview] = useState("");
  const [remove, setRemove] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );
  const [state, action, busy] = useActionState(async (previous: Awaited<ReturnType<typeof saveProfile>>, data: FormData) => {
    const result = await saveProfile(previous, data);
    if (result.success) {
      setPreview("");
      setRemove(false);
      setError("");
    }
    return result;
  }, {});
  const image = remove ? null : preview || info.avatar;
  const bind = (
    key: "firstName" | "lastName" | "phone" | "email" | "city" | "bio",
  ) => ({
    name: key,
    value: fields[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setFields({ ...fields, [key]: e.target.value }),
  });
  return (
    <>
      <section className="identity">
        <div
          className="portrait"
          style={image ? { backgroundImage: 'url("' + image + '")' } : {}}
        >
          {!image && (info.firstName[0] + info.lastName[0]).toUpperCase()}
        </div>
        <div>
          <h2>
            {info.firstName} {info.lastName}
          </h2>
          <p>
            @{info.username} · {info.role}
          </p>
          {info.team && <p>{info.team}</p>}
          <div className="photo-actions">
            <button type="button" onClick={() => file.current?.click()}>
              <FaCamera />
              {image ? "Cambiar foto" : "Agregar foto"}
            </button>
            {image && (
              <button
                type="button"
                onClick={() => {
                  setRemove(true);
                  setPreview("");
                  if (file.current) file.current.value = "";
                }}
              >
                Quitar foto
              </button>
            )}
          </div>
          <small>JPG, PNG o WebP · Hasta 900 KB</small>
          {error && <p role="alert">{error}</p>}
          {(preview || remove) && (
            <p role="status">Guardá los cambios para actualizar la foto.</p>
          )}
        </div>
        <dl>
          <dt>Miembro desde</dt>
          <dd>{info.created}</dd>
          <dt>Último ingreso</dt>
          <dd>{info.login}</dd>
        </dl>
      </section>
      <div className="account-columns">
        <form
          className="card account-info"
          action={action}
          onSubmit={(e) => {
            if (preview && !file.current?.files?.length) {
              e.preventDefault();
              setError("Volvé a elegir la foto antes de guardar.");
            }
          }}
        >
          <input
            hidden
            ref={file}
            type="file"
            name="photo"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setRemove(false);
              if (f.size > 900000) {
                setPreview("");
                e.target.value = "";
                setError("Elegí una foto de hasta 900 KB.");
                return;
              }
              setError("");
              setPreview(URL.createObjectURL(f));
            }}
          />
          {remove && <input type="hidden" name="removePhoto" value="1" />}
          <h2 className="section-title">
            <FaIdCard />
            Datos personales
          </h2>
          <p>
            Estos datos son privados. Tu perfil gamer se edita desde Comunidad.
          </p>
          <div className="account-pair">
            <label>
              Nombre
              <input
                className="input"
                {...bind("firstName")}
                required
                maxLength={60}
                autoComplete="given-name"
              />
            </label>
            <label>
              Apellido
              <input
                className="input"
                {...bind("lastName")}
                required
                maxLength={60}
                autoComplete="family-name"
              />
            </label>
          </div>
          <label>
            Correo electrónico
            <input
              className="input"
              type="email"
              {...bind("email")}
              required
              maxLength={254}
              autoComplete="email"
            />
          </label>
          {fields.email.trim().toLowerCase() !== info.email.toLowerCase() && (
            <div>
              <label htmlFor="confirmEmailPassword">
                Confirmá tu contraseña para cambiar el correo
              </label>
              <PasswordInput
                id="confirmEmailPassword"
                name="confirmEmailPassword"
                autoComplete="current-password"
                required
              />
              <small>Se cerrarán tus otras sesiones.</small>
            </div>
          )}
          <div className="account-pair">
            <label>
              Teléfono
              <input
                type="tel"
                className="input"
                {...bind("phone")}
                maxLength={25}
                placeholder="+595 981 000 000"
                autoComplete="tel"
              />
            </label>
            <label>
              Ciudad
              <input
                className="input"
                {...bind("city")}
                maxLength={70}
                placeholder="Asunción"
                autoComplete="address-level2"
              />
            </label>
          </div>
          <label>
            Sobre mí
            <textarea
              className="input"
              {...bind("bio")}
              maxLength={220}
              rows={3}
              placeholder="Contá cuál es tu función en la liga."
            />
            <small>{fields.bio.length} / 220</small>
          </label>
          {state.error && <p role="alert">{state.error}</p>}
          {state.success && <p role="status">Perfil actualizado.</p>}
          <button className="btn btn-primary" disabled={busy}>
            {busy ? "Guardando…" : "Guardar cambios"}
          </button>
        </form>
        {children}
      </div>
    </>
  );
}
export function OtherSessions() {
  const [state, action, busy] = useActionState(closeOthers, {});
  return (
    <details>
      <summary>Cerrar otras sesiones</summary>
      <form action={action}>
        <label htmlFor="password">Contraseña actual</label>
        <PasswordInput
          id="password"
          name="password"
          required
          autoComplete="current-password"
        />
        <button disabled={busy} className="btn btn-primary">
          Cerrar las demás sesiones
        </button>
        <p role="status">
          {state.error ||
            (state.success
              ? "Las otras sesiones se cerraron."
              : "Esta sesión seguirá abierta.")}
        </p>
      </form>
    </details>
  );
}

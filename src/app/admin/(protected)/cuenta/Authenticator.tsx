"use client";
import Image from "next/image";
import { useActionState } from "react";
import { factorAction } from "./factor";
export function Factor({
  enabled,
  recovered,
}: {
  enabled: boolean;
  recovered: boolean;
}) {
  const [state, act, busy] = useActionState(factorAction, {});
  return (
    <details open={recovered || undefined}>
      <summary>
        Verificación en dos pasos · {enabled ? "Activa" : "Inactiva"}
      </summary>
      <form action={act}>
        {state.qr && (
          <Image
            unoptimized
            src={state.qr}
            alt="QR de activación"
            width={180}
            height={180}
          />
        )}
        {state.secret ? (
          <p>
            Agregá esta clave en tu aplicación de autenticación como cuenta de
            tipo temporal (TOTP). Confirmá con el código generado y tu
            contraseña.
            <br />
            <code>{state.secret}</code>
          </p>
        ) : (
          <p>
            Usá una aplicación de autenticación para proteger el ingreso. Al
            cambiar esta opción se cierran las otras sesiones.
          </p>
        )}
        {state.backup && (
          <p role="status">
            Guardá este código de recuperación de un solo uso antes de salir.
            Solo se muestra ahora.
            <br />
            <code>{state.backup}</code>
          </p>
        )}
        <label>
          Contraseña actual
          <input
            className="input"
            type="password"
            name="password"
            autoComplete="current-password"
            required
          />
        </label>
        {recovered && (
          <p>
            Ingresaste con el código de recuperación. Durante 10 minutos podés
            desactivar la verificación con tu contraseña y volver a
            configurarla.
          </p>
        )}
        {((enabled && !recovered) || state.secret) && (
          <label>
            Código del autenticador{enabled ? " o de recuperación" : ""}
            <input
              className="input"
              name="code"
              autoComplete="one-time-code"
              required
            />
          </label>
        )}
        <p role="status">{state.error || state.done}</p>
        <button className="btn btn-primary" disabled={busy}>
          {enabled
            ? "Desactivar verificación"
            : state.secret
              ? "Confirmar activación"
              : "Configurar autenticador"}
        </button>
      </form>
    </details>
  );
}

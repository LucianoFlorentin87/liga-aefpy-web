"use client";

import { useActionState } from "react";
import { registerFanAction, type FanFormState } from "@/app/(public)/(with-crests)/cuenta/actions";
import { PasswordInput } from "@/components/PasswordInput";

const emptyState: FanFormState = {};

export function FanRegisterForm({ community=false }: {community?:boolean}={}) {
  const [state, formAction, pending] = useActionState(registerFanAction, emptyState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {community && <input type="hidden" name="comunidad" value="1" />}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="field-label" htmlFor="firstName">
            Nombre
          </label>
          <input id="firstName" name="firstName" autoComplete="given-name" required className="input" />
        </div>
        <div>
          <label className="field-label" htmlFor="lastName">
            Apellido
          </label>
          <input id="lastName" name="lastName" autoComplete="family-name" required className="input" />
        </div>
      </div>
      <div>
        <label className="field-label" htmlFor="email">
          Correo
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div>
        <label className="field-label" htmlFor="password">
          Contraseña <span>(mínimo 8 caracteres)</span>
        </label>
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={8} />
      </div>
      <div>
        <label className="field-label" htmlFor="confirmPassword">
          Confirmar contraseña
        </label>
        <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required minLength={8} />
      </div>

      {state.error && (
        <p role="alert" className="auth-form-error">
          {state.error}
        </p>
      )}

      <button type="submit" disabled={pending} className="btn btn-primary mt-1 w-full">
        {pending ? "Creando cuenta…" : "Crear cuenta"}
      </button>
    </form>
  );
}

"use client";
import { useFormStatus } from "react-dom";
export function Decision({
  op,
  children,
}: {
  op: string;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      name="op"
      value={op}
      disabled={pending}
      onClick={(event) => {
        const form = event.currentTarget.form;
        if (!form?.reportValidity()) return;
        const choice =
          form.querySelector("select")?.selectedOptions[0]?.textContent;
        if (
          !confirm(
            "¿Confirmar " +
              (choice
                ? choice + " para " + form.dataset.alias
                : event.currentTarget.innerText) +
              "?",
          )
        )
          event.preventDefault();
      }}
    >
      {pending ? "Guardando…" : children}
    </button>
  );
}

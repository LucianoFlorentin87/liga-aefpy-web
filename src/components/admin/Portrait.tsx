"use client";
import { useActionState, useState } from "react";
import { portrait } from "@/app/admin/(protected)/jugadores/portrait";
import { Modal } from "./Modal";
import { PlayerCardThumb } from "@/components/PlayerCardThumb";
import Image from "next/image";
export function Portrait({
  id,
  name,
  photo,
  card,
}: {
  id: string;
  name: string;
  photo?: string;
  card?: string | null;
}) {
  const [open, show] = useState(false);
  const [status, action, busy] = useActionState(portrait, "");
  return (
    <>
      <button
        type="button"
        className="portrait-edit"
        aria-label={"Editar foto de " + name}
        onClick={() => show(true)}
      >
        {photo ? (
          <Image alt="" width={48} height={48} unoptimized src={photo} />
        ) : (
          <PlayerCardThumb name={name} cardImageUrl={card} size={48} />
        )}
        <small>Foto</small>
      </button>
      <Modal open={open} title={"Foto · " + name} onClose={() => show(false)}>
        <form className="grid gap-4" action={action}>
          <input type="hidden" name="player" value={id} />
          <label>
            Foto del plantel · JPG, PNG o WebP hasta 900 KB
            <input
              name="photo"
              type="file"
              className="input"
              accept="image/jpeg,image/png,image/webp"
            />
          </label>
          <button className="btn btn-primary" disabled={busy}>
            Guardar foto
          </button>
          {photo && (
            <button
              name="op"
              value="remove"
              disabled={busy}
              onClick={(e) => {
                if (!confirm("¿Quitar la foto de " + name + "?"))
                  e.preventDefault();
              }}
            >
              Quitar foto
            </button>
          )}
          <span role="status">{status}</span>
        </form>
      </Modal>
    </>
  );
}

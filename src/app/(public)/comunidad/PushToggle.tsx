"use client";
import { useState, useEffect } from "react";
import { FaBell } from "react-icons/fa6";
import { device } from "./device";
export function PushToggle({ publicKey }: { publicKey: string }) {
  const [on, setOn] = useState(false),
    [busy, setBusy] = useState(false),
    [note, setNote] = useState("");
  useEffect(() => {
    if ("serviceWorker" in navigator)
      void navigator.serviceWorker
        .getRegistration("/comunidad")
        .then((r) => r?.pushManager?.getSubscription())
        .then((s) => setOn(!!s))
        .catch(() => {});
  }, []);
  async function toggle() {
    setBusy(true);
    try {
      if (
        !(
          "Notification" in window &&
          "PushManager" in window &&
          "serviceWorker" in navigator
        )
      ) {
        setNote(
          "Este navegador no admite notificaciones. En iPhone, agregá la web a Inicio.",
        );
        return;
      }
      if (!on && (await Notification.requestPermission()) !== "granted") {
        setNote("Habilitá las notificaciones en tu navegador.");
        return;
      }
      await navigator.serviceWorker.register("/community-sw.js", {
        scope: "/comunidad",
      });
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();
      if (on && existing) {
        await device(existing.endpoint);
        await existing.unsubscribe();
        setOn(false);
      } else {
        const sub =
          existing ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: publicKey,
          }));
        if (
          !(await device(
            sub.endpoint,
            sub.toJSON().keys as { auth: string; p256dh: string },
          ))
        )
          throw Error();
        setOn(true);
      }
      setNote("");
    } catch {
      setNote(
        "No se pudo conectar con el servicio de notificaciones. Volvé a intentarlo.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="pushbox">
      <div>
        <b>
          <FaBell /> Avisos en este dispositivo
        </b>
        <p>
          {note ||
            (!publicKey
              ? "Pendiente de configuración del servidor."
              : "Invitaciones, mensajes, torneos y próximos partidos.")}
        </p>
      </div>
      <button
        className="co-mini"
        disabled={!publicKey || busy}
        onClick={toggle}
      >
        {busy ? "Conectando…" : on ? "Desactivar" : "Activar avisos"}
      </button>
    </div>
  );
}

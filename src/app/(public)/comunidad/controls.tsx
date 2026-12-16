"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { FaRegCopy, FaCheck, FaXmark } from "react-icons/fa6";

export function Copy({ code, compact = false }: { code: string; compact?: boolean }) {
  const [state, set] = useState("");
  return (
    <button
      className="co-copy"
      title="Copiar ID"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          set("Copiado");
        } catch {
          set("Seleccioná el ID para copiarlo");
        }
        setTimeout(() => set(""), 2400);
      }}
    >
      {compact ? "Copiar ID" : code} {state === "Copiado" ? <FaCheck /> : <FaRegCopy />}
      <span aria-live="polite">{state}</span>
    </button>
  );
}
export function Popup({
  label,
  title,
  children,
  small = false,
  customHeader = false,
}: {
  label: ReactNode;
  title: string;
  children: ReactNode;
  small?: boolean;
  customHeader?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        className={small ? "co-mini" : "co-btn"}
        onClick={() => ref.current?.showModal()}
      >
        {label}
      </button>
      <dialog ref={ref} aria-label={title} className="co-dialog">
        <button
          className="co-close"
          aria-label="Cerrar"
          onClick={() => ref.current?.close()}
        >
          <FaXmark />
        </button>
        {!customHeader && <h3>{title}</h3>}
        {children}
      </dialog>
    </>
  );
}
export function Refresh({ notice }: { notice?: string }) {
  const router = useRouter();
  const [closed, set] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => set(true), 6000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    const t = setInterval(() => {
      if (
        !document.hidden &&
        !document.querySelector("dialog[open]") &&
        !document.activeElement?.closest("form")
      )
        router.refresh();
    }, 30000);
    return () => clearInterval(t);
  }, [router]);
  return notice && !closed ? (
    <div className="co-notice" role="status">
      {notice}
      <button aria-label="Cerrar aviso" onClick={() => set(true)}>
        <FaXmark />
      </button>
    </div>
  ) : null;
}

export function Countdown({ start, initial }: { start: number; initial: number }) {
  const [now, setNow] = useState(initial);
  useEffect(() => {
    if (start <= initial) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= start) clearInterval(timer);
    }, 10000);
    return () => clearInterval(timer);
  }, [start, initial]);
  const minutes = Math.ceil((start - now) / 60000);
  if (minutes <= 0) return <>En curso</>;
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor(minutes / 60) % 24;
  const remaining = [days && days+" d", hours && hours+" h", minutes % 60 && minutes % 60+" min"];
  return <>En {remaining.filter(Boolean).join(" ")}</>;
}

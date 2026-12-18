"use client";

import { useState } from "react";
import Link from "next/link";
import type { AdminNavIconKey } from "@/lib/admin-nav";
import { AdminNavIcon } from "@/components/admin/AdminNavIcon";

/**
 * Tarjeta de acceso rápido estilo "tool card": ícono, título y borde que se
 * resalta en hover — el mismo patrón de grilla de herramientas del panel,
 * aplicado como lanzador de secciones en el dashboard.
 */
export function AdminToolCard({ href, label, icon, category }: { href: string; label: string; icon: AdminNavIconKey; category: string }) {
  const [pressed, setPressed] = useState(false);
  return (
    <Link
      href={href}
      data-pressed={pressed || undefined}
      onPointerDown={(event) => setPressed(event.pointerType !== "mouse")}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      className="admin-tool-card group flex flex-col gap-2 rounded-xl border-2 border-[var(--color-gray-200)] bg-[var(--color-surface)] p-3.5 transition-colors hover:border-[var(--color-red-accent)]"
    >
      <div className="flex items-center justify-between">
        <span className="admin-tool-icon flex h-9 w-9 items-center justify-center rounded-lg motion-safe:transition-colors">
          <AdminNavIcon icon={icon} className="h-[18px] w-[18px]" />
        </span>
        <span className="text-[0.6rem] font-bold uppercase tracking-widest text-[var(--color-gray-500)]">{category}</span>
      </div>
      <span className="text-sm font-semibold text-[var(--color-navy-900)]">{label}</span>
    </Link>
  );
}

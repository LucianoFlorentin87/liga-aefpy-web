"use client";
import { useEffect, useId, useRef, useState } from "react";
import "./panel.css";
import "./workspace.css";
import {
  FaHouse,
  FaBell,
  FaTrophy,
  FaClipboardList,
  FaShieldHalved,
  FaUsers,
  FaCalendarDays,
  FaFutbol,
  FaGavel,
  FaBook,
  FaRankingStar,
  FaMedal,
  FaFlag,
  FaBan,
  FaScaleBalanced,
  FaNewspaper,
  FaVideo,
  FaGamepad,
  FaUserGear,
  FaClockRotateLeft,
  FaGear,
  FaGlobe,
  FaAnglesLeft,
  FaAnglesRight,
  FaChevronDown,
  FaUser,
  FaArrowRightFromBracket,
} from "react-icons/fa6";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { AdminNavGroup } from "@/lib/admin-nav";
import { AdminNavIcon } from "@/components/admin/AdminNavIcon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { logoutAction } from "@/app/admin/actions";

const icons: Record<string, typeof FaHouse> = {
  dashboard: FaHouse,
  notificaciones: FaBell,
  ligas: FaTrophy,
  inscripciones: FaClipboardList,
  equipos: FaShieldHalved,
  jugadores: FaUsers,
  partidos: FaCalendarDays,
  resultados: FaFutbol,
  comite: FaGavel,
  reglamento: FaBook,
  posiciones: FaRankingStar,
  goleadores: FaMedal,
  disciplina: FaFlag,
  sanciones: FaBan,
  "ajustes-puntos": FaScaleBalanced,
  noticias: FaNewspaper,
  videos: FaVideo,
  comunidad: FaGamepad,
  usuarios: FaUserGear,
  auditoria: FaClockRotateLeft,
  configuracion: FaGear,
  "mi-equipo": FaShieldHalved,
  "aceptar-reglamento": FaBook,
  inscripcion: FaClipboardList,
  historico: FaClockRotateLeft,
  cuenta: FaUser,
};
const workspaces = [
  ["ligas", "inscripciones", "equipos", "jugadores"],
  ["partidos", "resultados", "posiciones", "goleadores", "disciplina"],
  ["comite", "reglamento", "sanciones", "ajustes-puntos", "disciplina"],
  ["noticias", "videos", "comunidad"],
  ["usuarios", "auditoria", "configuracion", "cuenta", "notificaciones"],
];
const sectionNames: Record<string, string> = {
  ligas: "Ligas", partidos: "Fixture", resultados: "Resultados",
  posiciones: "Posiciones", "ajustes-puntos": "Ajustes", comite: "Comité",
  configuracion: "Configuración", "aceptar-reglamento": "Reglamento",
  cuenta: "Cuenta", notificaciones: "Avisos",
};

function SectionLinks({ route, delegate, groups }: {
  route: string; delegate: boolean; groups: AdminNavGroup[];
}) {
  const current = route.split("/")[2];
  const home = delegate ? "mi-equipo" : "dashboard";
  if (current === home) return null;
  const items = groups.flatMap(group => group.items);
  const group = delegate
    ? ["comite", "aceptar-reglamento", "notificaciones", "cuenta"]
    : workspaces.find(keys => keys.includes(current)) ?? [];
  const visible = [home, ...group].filter(key =>
    key === "cuenta" || items.some(item => item.href === "/admin/" + key)
  );
  return (
    <nav className="workspace-nav" aria-label="Secciones relacionadas">
      {visible.map(key => {
        const href = "/admin/" + key;
        const Icon = icons[key];
        return <Link key={key} href={href} aria-current={key === current ? "page" : undefined}>
          <Icon aria-hidden="true" />
          {key === home ? "Resumen" : sectionNames[key] ?? items.find(i => i.href === href)?.label}
        </Link>;
      })}
    </nav>
  );
}

function SidebarNav({
  groups,
  counts,
  onNavigate,
}: {
  counts: Record<string, number>;
  groups: AdminNavGroup[];
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const [search, setSearch] = useState("");
  const [closed, fold] = useState<Record<string, boolean>>({});
  const normalize = (text: string) =>
    text
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const term = normalize(search.trim());
  const filtered = groups
    .map((group) => ({
      ...group,
      items: group.items.filter(
        (item) =>
          !term || normalize(item.label + " " + group.title).includes(term),
      ),
    }))
    .filter((group) => group.items.length > 0);
  return (
    <>
      <label className="admin-nav-search">
        <span className="sr-only">Buscar en el menú</span>
        <input
          type="search"
          placeholder="Buscar sección…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape" && search) {
              setSearch("");
              event.stopPropagation();
            }
          }}
        />
      </label>
      <nav aria-label="Navegación del panel" className="admin-sidebar-nav">
        {filtered.map((group, index) => (
          <section key={group.title || index}>
            {group.title && (
              <h2>
                <button
                  className="fold"
                  aria-expanded={!!term || !closed[group.title]}
                  onClick={() =>
                    fold({ ...closed, [group.title]: !closed[group.title] })
                  }
                >
                  <AdminNavIcon icon={group.icon} />
                  <span>{group.title}</span>
                  <FaChevronDown />
                </button>
              </h2>
            )}
            {(term || !closed[group.title]) &&
              group.items.map((item) => {
                const key = item.href.split("/").pop()!;
                const Icon = icons[key] || FaHouse;
                const active =
                  pathname === item.href ||
                  pathname.startsWith(item.href + "/");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      setSearch("");
                      onNavigate?.();
                    }}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon />
                    <span>{item.label}</span>
                    {!!counts[key] && <b>{counts[key]}</b>}
                  </Link>
                );
              })}
          </section>
        ))}
        {!filtered.length && (
          <p role="status" className="px-3 text-xs text-white/60">
            No se encontraron secciones.
          </p>
        )}
      </nav>
    </>
  );
}
function SidebarBrand({
  roleLabel,
  orgTagline,
}: {
  roleLabel: string;
  orgTagline: string;
}) {
  return (
    <div className="admin-sidebar-brand">
      <span className="admin-brand-mark">
        AEFPY<span> / CONTROL</span>
      </span>
      <p>{roleLabel}</p>
      <small>{orgTagline}</small>
    </div>
  );
}
export function AdminShell({
  counts,
  avatar,
  notices,
  navGroups,
  userLabel,
  roleLabel,
  orgName,
  orgTagline,
  seasonName,
  seasonStatus,
  unreadNotifications,
  children,
}: {
  counts: Record<string, number>;
  avatar?: string | null;
  notices: { id: string; title: string; readAt: Date | null }[];
  navGroups: AdminNavGroup[];
  userLabel: string;
  roleLabel: string;
  orgName: string;
  orgTagline: string;
  seasonName: string;
  seasonStatus: string;
  unreadNotifications: number;
  children: React.ReactNode;
}) {
  const router = useRouter();
  useEffect(() => {
    let last = "";
    const stop = new AbortController();
    async function check() {
      if (document.hidden) return;
      try {
        const res = await fetch("/admin/avisos", {
          signal: stop.signal,
          cache: "no-store",
        });
        if (!res.ok || res.redirected) return;
        const { count, time } = await res.json();
        if (count !== unreadNotifications || (last && last !== time))
          router.refresh();
        last = time;
      } catch {
        /* Recuperar en la próxima consulta. */
      }
    }
    const interval = setInterval(check, 15000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(interval);
      stop.abort();
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, unreadNotifications]);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLElement>(null);
  const menuId = useId();
  useEffect(() => {
    if (!mobileOpen) return;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const drawer = drawerRef.current;
    const focusables = () =>
      Array.from(
        drawer?.querySelectorAll<HTMLElement>(
          "a[href],button:not([disabled]),input:not([disabled])",
        ) || [],
      );
    focusables()[0]?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        toggleRef.current?.focus();
      }
      if (event.key === "Tab") {
        const items = focusables();
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    }
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onDesktop = () => {
      if (desktop.matches) setMobileOpen(false);
    };
    desktop.addEventListener("change", onDesktop);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", onKey);
      desktop.removeEventListener("change", onDesktop);
    };
  }, [mobileOpen]);

  const [mini, collapse] = useState(false);
  const route = usePathname();
  const delegate = navGroups.some((g) =>
    g.items.some((i) => i.href === "/admin/mi-equipo"),
  );
  const tabs = delegate
    ? ["mi-equipo", "comite", "notificaciones", "cuenta"]
    : [
        "dashboard",
        ...(navGroups
          .flatMap((g) => g.items)
          .some((i) => i.href === "/admin/partidos")
          ? ["partidos"]
          : []),
        "notificaciones",
        "cuenta",
      ];
  const labels: Record<string, string> = {
    "mi-equipo": "Equipo",
    comite: "Comité",
    dashboard: "Inicio",
    partidos: "Partidos",
    notificaciones: "Avisos",
    cuenta: "Cuenta",
  };
  useEffect(() => {
    function dismiss(e: Event) {
      document
        .querySelectorAll<HTMLDetailsElement>(".pop[open]")
        .forEach((d) => {
          if (
            e instanceof KeyboardEvent
              ? e.key === "Escape"
              : !d.contains(e.target as Node)
          )
            d.open = false;
        });
    }
    document.addEventListener("click", dismiss);
    document.addEventListener("keydown", dismiss);
    return () => {
      document.removeEventListener("click", dismiss);
      document.removeEventListener("keydown", dismiss);
    };
  }, []);
  const sidebar = (
    <>
      <SidebarBrand roleLabel={roleLabel} orgTagline={orgTagline} />
      <div className="admin-sidebar-season">
        <span>Liga actual</span>
        <strong>{seasonName}</strong>
        <small>
          <i />
          {seasonStatus === "INSCRIPCION"
            ? "Inscripciones"
            : seasonStatus === "FINALIZADA"
              ? "Finalizada"
              : "En curso"}
        </small>
      </div>
      <SidebarNav
        counts={counts}
        groups={navGroups}
        onNavigate={() => setMobileOpen(false)}
      />
      <Link href="/" className="admin-back-site">
        Ver sitio público <span aria-hidden="true">↗</span>
      </Link>
    </>
  );
  return (
    <div className="admin-arena" data-mini={mini}>
      <a href="#admin-main" className="league-skip-link">
        Saltar al contenido
      </a>
      <header className="admin-topbar">
        <div className="flex min-w-0 items-center gap-3">
          <button
            className="admin-icon-button hidden lg:flex"
            aria-label={mini ? "Expandir menú" : "Contraer menú"}
            onClick={() => collapse(!mini)}
          >
            {mini ? <FaAnglesRight /> : <FaAnglesLeft />}
          </button>
          <button
            ref={toggleRef}
            type="button"
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={mobileOpen}
            aria-controls={menuId}
            onClick={() => setMobileOpen((value) => !value)}
            className="admin-icon-button lg:hidden"
          >
            <svg
              aria-hidden="true"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Link
            href="/"
            className="admin-topbar-brand"
            aria-label={orgName + " · sitio público"}
          >
            <Image
              className="league-crest"
              src="/logo-liga-aefpy.png"
              alt=""
              width={38}
              height={38}
            />
            <span>{orgName}</span>
          </Link>
          <span className="admin-role-tag">{roleLabel}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1 sm:gap-3">
          <div className="hidden text-right md:block">
            <p className="text-xs font-bold">{userLabel}</p>
            <p className="text-[0.65rem] text-[var(--color-gray-500)]">
              {roleLabel}
            </p>
          </div>
          <Link
            href="/"
            className="admin-icon-button"
            aria-label="Ver sitio público"
          >
            <FaGlobe />
          </Link>
          <details className="pop" key={"notice" + route}>
            <summary aria-label="Notificaciones">
              <FaBell />
              {unreadNotifications > 0 && <b>{unreadNotifications}</b>}
            </summary>
            <div>
              <strong>Notificaciones</strong>
              {notices.map((n) => (
                <p key={n.id}>
                  {!n.readAt && "● "}
                  {n.title}
                </p>
              ))}
              {!notices.length && <p>Sin avisos nuevos</p>}
              <Link href="/admin/notificaciones">Abrir bandeja ↗</Link>
            </div>
          </details>
          <ThemeToggle className="admin-theme-toggle text-[var(--color-gray-600)]" />
          <details className="pop" key={"profile" + route}>
            <summary
              aria-label="Mi cuenta"
              style={avatar ? { backgroundImage: "url(" + avatar + ")" } : {}}
            >
              {!avatar &&
                userLabel
                  .split(" ")
                  .map((s) => s[0])
                  .slice(0, 2)
                  .join("")}
            </summary>
            <div>
              <strong>{userLabel}</strong>
              <Link href="/admin/cuenta">
                <FaUser /> Mi cuenta
              </Link>
              <form action={logoutAction}>
                <button>
                  <FaArrowRightFromBracket /> Cerrar sesión
                </button>
              </form>
            </div>
          </details>
        </div>
      </header>
      <div className="admin-frame">
        <aside className="admin-sidebar hidden lg:flex">{sidebar}</aside>
        {mobileOpen && (
          <div className="admin-mobile-layer lg:hidden">
            <button
              className="admin-drawer-backdrop"
              aria-label="Cerrar navegación"
              onClick={() => {
                setMobileOpen(false);
                toggleRef.current?.focus();
              }}
            />
            <aside
              id={menuId}
              ref={drawerRef}
              role="dialog"
              aria-modal="true"
              aria-label="Menú del panel"
              className="admin-sidebar admin-mobile-sidebar"
            >
              <button
                className="admin-drawer-close"
                onClick={() => {
                  setMobileOpen(false);
                  toggleRef.current?.focus();
                }}
              >
                Cerrar menú <span aria-hidden="true">×</span>
              </button>
              {sidebar}
            </aside>
          </div>
        )}
        <nav className="dock" aria-label="Accesos rápidos">
          {tabs.map((k) => {
            const Icon = icons[k];
            return (
              <Link
                aria-current={route === "/admin/" + k ? "page" : undefined}
                key={k}
                href={"/admin/" + k}
              >
                <Icon />
                {labels[k]}
              </Link>
            );
          })}
        </nav>
        <main id="admin-main" tabIndex={-1} className="admin-main" data-section={route.split("/")[2]}>
          <SectionLinks route={route} delegate={delegate} groups={navGroups} />
          {children}
        </main>
      </div>
    </div>
  );
}

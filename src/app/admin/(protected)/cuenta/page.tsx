import { Factor } from "./Authenticator";
import { requireAuth } from "@/lib/permissions";
import { roleLabel } from "@/lib/format";
import { prisma } from "@/lib/db";
import { ChangePasswordForm } from "@/components/admin/ChangePasswordForm";
import { Editor, OtherSessions } from "./Editor";
import { FaUserShield, FaClockRotateLeft } from "react-icons/fa6";
import "./account.css";

export const metadata = { title: "Mi cuenta" };
const date = (d: Date, time = false) =>
  d.toLocaleString("es-PY", {
    timeZone: "America/Asuncion",
    dateStyle: "medium",
    ...(time ? { timeStyle: "short" } : {}),
  });
export default async function CuentaPage() {
  const { user, session } = await requireAuth();
  const [factor, access] = await Promise.all([
    prisma.staffFactor.count({ where: { userId: user.id } }),
    prisma.staffAccess.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);
  const [profile, team, logs] = await Promise.all([
    prisma.accountProfile.findUnique({ where: { userId: user.id } }),
    user.teamId
      ? prisma.team.findUnique({
          where: { id: user.teamId },
          select: { name: true },
        })
      : null,
    prisma.activityLog.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, message: true, createdAt: true },
    }),
  ]);
  return (
    <div className="my-account admin-preferences">
      <header className="admin-page-heading">
        <p className="arena-overline">Panel / {roleLabel(session.role)}</p>
        <h1>Mi cuenta</h1>
      </header>
      <Editor
        info={{
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          username: user.username,
          role: roleLabel(session.role),
          team: team?.name,
          created: date(user.createdAt),
          login: user.lastLoginAt
            ? date(user.lastLoginAt, true)
            : "Sin registro",
          avatar: profile?.avatar,
          city: profile?.city || "",
          phone: profile?.phone || "",
          bio: profile?.bio || "",
        }}
      >
        <section className="card account-security">
          <h2 className="section-title">
            <FaUserShield />
            Seguridad
          </h2>
          {user.mustChangePassword && (
            <p className="rounded-lg bg-[var(--color-amber-bg)] p-3 text-sm text-[var(--color-amber-text)]">
              Tu contraseña es temporal. Cambiala para proteger tu cuenta.
            </p>
          )}
          <h3>Cambiar contraseña</h3>
          <p>
            Usá al menos 8 caracteres. Al cambiarla se cierran las otras
            sesiones.
          </p>
          <ChangePasswordForm />
          <Factor
            recovered={
              !!session.recoveredUntil && session.recoveredUntil > new Date().getTime()
            }
            enabled={factor > 0}
          />
          <OtherSessions />
        </section>
      </Editor>
      <section className="account-log card">
        <h2 className="section-title">Últimos accesos</h2>
        {access.length ? (
          access.map((a) => (
            <div key={a.id}>
              {a.device}
              <time>{date(a.createdAt, true)}</time>
            </div>
          ))
        ) : (
          <p>Los dispositivos aparecerán a partir de tu próximo ingreso.</p>
        )}
      </section>
      <section className="account-log card">
        <h2 className="section-title">
          <FaClockRotateLeft />
          Actividad reciente
        </h2>
        {logs.length ? (
          logs.map((l) => (
            <div key={l.id}>
              <span>{l.message}</span>
              <time dateTime={l.createdAt.toISOString()}>
                {date(l.createdAt, true)}
              </time>
            </div>
          ))
        ) : (
          <p>Todavía no hay actividad registrada.</p>
        )}
      </section>
    </div>
  );
}

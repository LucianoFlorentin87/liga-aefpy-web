import { requireAuth } from "@/lib/permissions";
import { can } from "@/lib/permissions";
import { ADMIN_NAV, DELEGADO_NAV } from "@/lib/admin-nav";
import { roleLabel } from "@/lib/format";
import { AdminShell } from "@/components/admin/AdminShell";
import { prisma, getCurrentSeason } from "@/lib/db";

export default async function ProtectedAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [{ user, session }, settings, season] = await Promise.all([
    requireAuth(),
    prisma.tournamentSettings.findUnique({ where: { id: "settings" } }),
    getCurrentSeason(),
  ]);

  const unreadNotifications = await prisma.notification.count({
    where: { recipientId: user.id, readAt: null },
  });

  const [photo, notices, registrations, disputes] = await Promise.all([
    prisma.accountProfile.findUnique({
      where: { userId: user.id },
      select: { avatar: true },
    }),
    prisma.notification.findMany({
      where: { recipientId: user.id },
      orderBy: { createdAt: "desc" },
      take: 3,
      select: { id: true, title: true, readAt: true },
    }),
    can(session.role, "inscripciones")
      ? prisma.leagueRegistration.count({ where: { status: "PENDIENTE" } })
      : 0,
    session.role === "SUPERADMIN"
      ? prisma.communityResult.count({ where: { state: "disputed" } })
      : 0,
  ]);
  const navGroups =
    session.role === "DELEGADO"
      ? DELEGADO_NAV
      : ADMIN_NAV.map((group) => ({
          ...group,
          items: group.items.filter(
            (item) => !item.resource || can(session.role, item.resource),
          ),
        })).filter((group) => group.items.length > 0);

  return (
    <AdminShell
      avatar={photo?.avatar}
      notices={notices}
      counts={{
        notificaciones: unreadNotifications,
        inscripciones: registrations,
        comunidad: disputes,
      }}
      unreadNotifications={unreadNotifications}
      seasonName={season.name}
      seasonStatus={season.status}
      navGroups={navGroups}
      userLabel={`${session.firstName} ${session.lastName}`}
      roleLabel={roleLabel(session.role)}
      orgName={settings?.orgName ?? "Liga AEFPY"}
      orgTagline={settings?.orgTagline ?? "Asociación de Efootball Paraguay"}
    >
      {children}
    </AdminShell>
  );
}

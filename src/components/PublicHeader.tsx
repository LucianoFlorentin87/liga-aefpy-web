import Link from "next/link";
import { prisma } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { PublicNavMenu } from "@/components/PublicNavMenu";
import { MobileMenuButton } from "@/components/MobileMenuButton";
import { ThemeToggle } from "@/components/ThemeToggle";
import { getAccountVoter } from "@/lib/voter";
import { logoutFanAction } from "@/app/(public)/(with-crests)/cuenta/actions";
import { logoutAction as logoutStaffAction } from "@/app/admin/actions";

export async function PublicHeader() {
  const [voter, settings] = await Promise.all([
    getAccountVoter(),
    prisma.tournamentSettings.findUnique({ where: { id: "settings" } }),
  ]);

  return (
    <header className="league-header sticky top-0 z-50 border-b border-white/10 bg-[var(--color-navy-950)]">
      <div className="mx-auto flex h-16 max-w-[100rem] items-center justify-between px-4">
        <Link href="/" className="flex shrink-0 items-center">
          <Logo size={38} variant="light" showTagline={false} name={settings?.orgName ?? "Liga AEFPY"} />
        </Link>

        <PublicNavMenu />

        <div className="league-tools flex items-center gap-2">
          {voter ? (
            <div className="league-account hidden xl:flex items-center">
              <span className="max-w-32 truncate px-2 text-[0.78rem] font-semibold text-white/80">
                Hola, {voter.firstName}
                {voter.kind === "staff" && " (Delegado)"}
              </span>
              <form action={voter.kind === "fan" ? logoutFanAction : logoutStaffAction}>
                <button
                  type="submit"
                  className="league-account-action"
                >
                  Salir
                </button>
              </form>
            </div>
          ) : (
            <div className="league-account hidden xl:flex items-center">
              <Link
                href="/cuenta/login"
                className="league-account-action"
              >
                Ingresar
              </Link>
              <Link
                href="/cuenta/registro"
                className="league-account-action"
              >
                Registrarme
              </Link>
            </div>
          )}
          <Link
            href="/admin"
            className="league-admin-link hidden xl:inline-flex"
          >
            Administración
          </Link>
          <ThemeToggle className="text-white/75 hover:bg-white/10 hover:text-white" />
          <MobileMenuButton voter={voter} />
        </div>
      </div>
    </header>
  );
}

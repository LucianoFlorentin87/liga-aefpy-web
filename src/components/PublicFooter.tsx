import Link from "next/link";
import { prisma } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { PUBLIC_NAV_FLAT } from "@/components/PublicNav";

export async function PublicFooter() {
  const settings = await prisma.tournamentSettings.findUnique({ where: { id: "settings" } });
  const orgName = settings?.orgName ?? "Liga AEFPY";
  const orgTagline = settings?.orgTagline ?? "Asociación de Efootball Paraguay";
  const footerDescription =
    settings?.footerDescription ?? "Torneo oficial organizado por la Liga AEFPY (Asociación de Efootball Paraguay).";

  return (
    <footer className="league-footer mt-auto border-t border-white/10 bg-[var(--color-navy-950)]">
      <div className="container-page flex flex-col items-center gap-6 py-10 text-center">
        <div>
          <Logo size={34} variant="light" name={orgName} tagline={orgTagline} />
          <p className="mt-3 max-w-xs text-[0.8rem] leading-relaxed text-white">{footerDescription}</p>
        </div>

        <nav className="grid grid-cols-2 gap-x-8 gap-y-1.5 text-[0.8rem] sm:grid-cols-3">
          {PUBLIC_NAV_FLAT.map((item) => (
            <Link key={item.href} href={item.href} className="inline-flex min-h-9 items-center justify-center text-white">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="border-t border-white/10 py-4">
        <p className="container-page text-center text-[0.72rem] text-white">
          © {new Date().getFullYear()} {orgName} — {orgTagline}. Todos los derechos reservados — prohibida su
          reproducción total o parcial sin autorización.
        </p>
      </div>
    </footer>
  );
}

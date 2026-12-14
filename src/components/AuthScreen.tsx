import type { ReactNode } from "react";
import Link from "next/link";
import { Logo } from "@/components/Logo";

type AuthMode = "staff" | "fan" | "recovery";
const FOOTER = {
  staff: "Administradores / Delegados",
  fan: "Comunidad / eFootball",
  recovery: "Acceso al panel / eFootball",
};

/** Shared visual shell; authentication and redirect decisions stay in each page. */
export function AuthScreen({ children, orgName = "Liga AEFPY", orgTagline = "Asociación de Efootball Paraguay", mode = "staff" }: {
  children: ReactNode; orgName?: string; orgTagline?: string; mode?: AuthMode;
}) {
  return <div className="auth-screen auth-palette">
    <header className="auth-topbar"><Link href="/" aria-label={orgName + " · inicio"}><Logo size={38} variant="light" showTagline={false} name={orgName} /></Link><Link href="/" className="auth-back-link"><span aria-hidden="true">↖</span> Volver a la liga</Link></header>
    <div className={mode === "recovery" ? "auth-layout" : "auth-layout auth-match"}>
      {mode !== "recovery" && (
        <div aria-hidden="true" className="auth-art">
          <p>La liga.<br /><em>Tu juego.</em></p>
        </div>
      )}
      <main className="auth-main">{children}</main>
    </div>
    <footer className="auth-footer"><span>{orgTagline}</span><span>{FOOTER[mode]}</span></footer>
  </div>;
}
export function AuthCard({ children }: { children: ReactNode }) {
  return <div className="auth-card auth-palette">{children}</div>;
}

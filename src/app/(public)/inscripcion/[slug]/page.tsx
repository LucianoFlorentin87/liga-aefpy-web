import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCurrentSeasonId, seasonAdminDb } from "@/lib/db";
import { requireActiveUser } from "@/lib/auth";
import { registrationIsOpen } from "@/lib/league-validation";
import { LeagueActionForm } from "@/components/LeagueActionForm";
import { submitLeagueRegistration } from "../actions";
import { formatDateShort } from "@/lib/format";
export const dynamic = "force-dynamic";
export const metadata = { title: "Inscripción de equipos" };

export default async function RegistrationPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [season, auth, currentId] = await Promise.all([
    seasonAdminDb.season.findUnique({ where: { slug }, select: { id: true, name: true, slug: true, status: true, registrationOpen: true, registrationDeadline: true } }),
    requireActiveUser(), getCurrentSeasonId(),
  ]);
  if (!season) notFound();
  const preview = auth?.user.role.key === "SUPERADMIN" && season.id === currentId;
  const user = auth?.user.role.key === "DELEGADO" ? auth.user : undefined;
  const request = user ? await seasonAdminDb.leagueRegistration.findFirst({ where: { seasonId: season.id, userId: user.id }, select: { status: true, teamId: true, teamName: true, reviewNote: true } }) : null;
  const hasTeam = user?.teamId ? Boolean(await seasonAdminDb.team.findFirst({ where: { id: user.teamId, seasonId: season.id }, select: { id: true } })) : false;
  const open = season.id === currentId && registrationIsOpen(season);
  if (!open && !preview && !request && !hasTeam) {
    return (
      <section className="registration-closed" aria-labelledby="registration-title">
        <Image className="league-crest" src="/logo-liga-aefpy.png" alt="" width={80} height={80} />
        <p className="closed-season">{season.name}</p>
        <h1 id="registration-title">Inscripciones cerradas</h1>
        <p className="closed-message">Si ya inscribiste a tu equipo, ingresá al panel del delegado para consultar el estado de tu solicitud.</p>
        <Link className="closed-panel" href="/admin/login">Ingresar al panel <span aria-hidden="true">→</span></Link>
        <nav aria-label="Más información de la liga">
          <Link href="/equipos">Ver equipos</Link>
          <Link href="/fixture">Ver fixture</Link>
          <Link href="/historico">Ligas anteriores</Link>
        </nav>
      </section>
    );
  }

  return (
    <section className="team-signup" aria-labelledby="team-signup-title">
      <div>
        <header>
          <p>{season.name}</p>
          <h1 id="team-signup-title">{request || hasTeam ? "Estado de inscripción" : "Inscripción de equipo"}</h1>
          {open && !request && !hasTeam && season.registrationDeadline && (
            <p>Inscripción hasta el {formatDateShort(season.registrationDeadline)}, hora de Paraguay.</p>
          )}
        </header>
        {preview && (
          <aside className="team-preview">
            <strong>Vista previa para superadmin</strong>
            <p>Inscripciones {open ? "abiertas" : "cerradas"}. Podés probar los campos sin enviar la solicitud.</p>
            <Link href="/admin/ligas">Volver al control de ligas</Link>
          </aside>
        )}
        {request ? <div role="status"><p className="arena-overline">{request.status === "APROBADA" && !request.teamId ? "EQUIPO ELIMINADO" : request.status}</p><h2 className="mt-3 text-2xl font-extrabold">{request.teamName}</h2><p className="mt-3 text-sm text-[var(--color-gray-500)]">{request.status === "PENDIENTE" ? "Recibimos la inscripción. Está pendiente de revisión por la organización." : request.status === "APROBADA" && !request.teamId ? "La inscripción original se conserva, pero el equipo fue eliminado. Contactá a la organización para aprobar su reincorporación durante inscripciones abiertas. Conservás tu cuenta." : request.status === "APROBADA" ? "Tu equipo fue aprobado. Ya podés ingresar al panel para preparar el plantel." : "La solicitud no fue aprobada. Podés consultar con la organización."}</p>{request.reviewNote && <p className="league-warning mt-4">{request.reviewNote}</p>}{request.status === "APROBADA" && request.teamId && <Link className="btn btn-primary mt-5" href="/admin/mi-equipo">Administrar mi equipo ↗</Link>}</div>
        : hasTeam ? <div><h2 className="section-title">Tu equipo ya está inscrito</h2><Link className="btn btn-primary mt-5" href="/admin/mi-equipo">Administrar mi equipo ↗</Link></div>
        : auth && auth.user.role.key !== "DELEGADO" && !preview ? <p className="text-sm">La inscripción está destinada a delegados. Ingresá con una cuenta de delegado para inscribir tu equipo.</p>
        : <>{user ? <p className="mt-2 mb-6 text-sm text-[var(--color-gray-500)]">La solicitud quedará vinculada a {user.firstName} {user.lastName} ({user.username}). Conservás tu cuenta actual.</p> : preview ? null : <p className="mt-2 mb-6 text-sm text-[var(--color-gray-500)]">¿Ya sos delegado? <Link className="font-bold underline" href="/admin/login">Ingresá con tu cuenta</Link> antes de inscribir al equipo.</p>}
          <LeagueActionForm action={submitLeagueRegistration} buttonLabel="Enviar solicitud de inscripción" preview={preview}>
            <h2>Datos del equipo</h2>
            <input type="hidden" name="seasonId" value={season.id} />
            <div className="grid gap-4 sm:grid-cols-2"><label className="league-field sm:col-span-2">Nombre del equipo<input name="teamName" required minLength={2} maxLength={80} className="input" autoComplete="organization" /></label><label className="league-field">Abreviatura<input name="shortName" required minLength={2} maxLength={6} className="input" placeholder="Ej.: CFC" /></label><label className="league-field">Gamertag / ID de juego<input name="gamertag" required minLength={2} maxLength={80} className="input" /></label></div>
            {!user && <><h2>Cuenta del delegado</h2><div className="grid gap-4 sm:grid-cols-2"><label className="league-field">Nombre<input name="firstName" required maxLength={60} autoComplete="given-name" className="input" /></label><label className="league-field">Apellido<input name="lastName" required maxLength={60} autoComplete="family-name" className="input" /></label><label className="league-field sm:col-span-2">Correo<input name="email" type="email" required maxLength={160} autoComplete="email" className="input" /></label><label className="league-field sm:col-span-2">Usuario para el panel<input name="username" required minLength={3} maxLength={40} pattern="[a-zA-Z0-9._-]+" autoComplete="username" className="input" /></label><label className="league-field">Contraseña<input name="password" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className="input" /></label><label className="league-field">Repetir contraseña<input name="confirmPassword" type="password" required minLength={10} maxLength={72} autoComplete="new-password" className="input" /></label></div></>}
            <label className="league-field">Teléfono de contacto<input name="phone" type="tel" required minLength={6} maxLength={30} autoComplete="tel" className="input" /></label>
            <div hidden aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <label className="league-checkbox"><input name="consent" type="checkbox" required />Acepto que la organización use estos datos para gestionar la inscripción y contactar al delegado.</label>
            <p className="text-xs text-[var(--color-gray-500)]">El envío no confirma la participación. La cuenta nueva se habilitará cuando la organización apruebe al equipo.</p>
          </LeagueActionForm>
        </>}
        <footer><Link href="/historico">Ver ligas anteriores</Link></footer>
      </div>
    </section>
  );
}

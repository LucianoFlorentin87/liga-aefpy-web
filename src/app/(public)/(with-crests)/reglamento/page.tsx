import { currentRegulation } from "@/lib/regulations";
import type { Metadata } from "next";
import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";

export const metadata: Metadata = { title: "Reglamento" };
export const dynamic = "force-dynamic";

export default async function ReglamentoPage() {
  const settings = await prisma.tournamentSettings.findUnique({ where: { id: "settings" } });
  const publication=await currentRegulation();
  const pdfUrl = publication?.pdfUrl ?? settings?.rulesPdfUrl ?? null;
  const content = settings?.rulesContent?.trim() ?? "";

  return (
    <div>
      <PageHeader title="Reglamento" subtitle="Reglamento oficial del torneo." />
      <div className="container-page py-8">
        {!publication && <aside className="card mb-6 p-5" aria-label="Reglamento v1.1 para consulta">
          <h2 className="font-bold">Reglamento v1.1 - Documento para consulta</h2>
          <p className="mt-2 text-sm">Versión del 29 de octubre de 2026. Pendiente de adopción oficial para esta edición; su disponibilidad no reemplaza el reglamento vigente.</p>
          <a className="mt-3 inline-block underline font-semibold" href="/documentos/Reglamento_AEFPY_v1.1.pdf" target="_blank" rel="noreferrer">Consultar PDF v1.1</a>
        </aside>}
        {publication && <div className="card mb-6 p-5"><h2 className="font-bold">Reglamento vigente - Versión {publication.version}</h2><p className="mt-2 text-sm">Adoptado para esta edición desde {new Intl.DateTimeFormat("es-PY",{timeZone:"America/Asuncion",dateStyle:"long",timeStyle:"short"}).format(publication.effectiveAt)} (Paraguay). Cada delegado registra su aceptación con su propia cuenta al ingresar a su perfil.</p></div>}
        {pdfUrl ? (
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-gray-200)] px-4 py-2.5">
              <span className="text-xs font-semibold text-[var(--color-gray-500)]">Documento oficial (PDF)</span>
              <a href={pdfUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-current px-4 text-sm font-bold text-[var(--color-red-accent)] hover:underline">
                Abrir reglamento (PDF) ↗
              </a>
            </div>
            <iframe src={pdfUrl} title="Reglamento oficial" loading="lazy" className="hidden h-[80vh] w-full md:block" />
          </div>
        ) : content ? (
          <div className="card p-6">
            <div className="flex flex-col gap-4 text-sm leading-relaxed text-[var(--color-gray-800)]">
              {content.split(/\n{2,}/).map((paragraph, i) => (
                <p key={i} className="whitespace-pre-wrap">
                  {paragraph}
                </p>
              ))}
            </div>
          </div>
        ) : !publication ? null : (
          // pdfUrl sale de publication.pdfUrl (obligatorio en el modelo) o de
          // settings.rulesPdfUrl — si no hay publication y llegamos acá, ya
          // se mostró el aviso de la v1.1 arriba; repetir "no publicado"
          // contradice ese aviso en la misma pantalla.
          <div className="card p-6">
            <EmptyState title="Próximamente" hint="El reglamento todavía no fue publicado por la organización." />
          </div>
        )}
      </div>
    </div>
  );
}

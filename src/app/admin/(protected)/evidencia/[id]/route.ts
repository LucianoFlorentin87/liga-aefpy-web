import { requireAuth, requireDelegate, can } from "@/lib/permissions";
import { prisma } from "@/lib/db";
export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { session } = await requireAuth();
  const teamId =
    session.role === "DELEGADO" ? (await requireDelegate()).teamId : undefined;
  if (!teamId && !can(session.role, "inscripciones"))
    return new Response(null, { status: 403 });
  const row = await prisma.panelEntry.findFirst({
    where: { id: (await params).id, teamId, kind: "Resultado" },
    select: { evidence: true },
  });
  if (!row?.evidence) return new Response(null, { status: 404 });
  return new Response(
    new Uint8Array(Buffer.from(row.evidence.split(",")[1], "base64")),
    {
      headers: {
        "Content-Type": "image/jpeg",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    },
  );
}

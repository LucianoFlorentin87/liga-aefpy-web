import { requireAuth } from "@/lib/permissions";
import { prisma } from "@/lib/db";

export async function GET() {
  const { session } = await requireAuth();
  const items = await prisma.notification.aggregate({
    where: { recipientId: session.sub, readAt: null },
    _count: true,
    _max: { createdAt: true },
  });
  return Response.json(
    { count: items._count, time: items._max.createdAt },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

"use server";
import {
  requireAuth,
  requireDelegate,
  requirePermission,
} from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
export async function portrait(_: string, data: FormData) {
  const { session, user } = await requireAuth();
  const teamId =
    session.role === "DELEGADO" ? (await requireDelegate()).teamId : undefined;
  if (!teamId) await requirePermission("jugadores");
  const playerId = String(data.get("player"));
  const file = data.get("photo");
  let image = "";
  if (data.get("op") !== "remove") {
    if (!(file instanceof File) || !file.size || file.size > 900000)
      return "Elegí una imagen de hasta 900 KB.";
    try {
      const source = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 20000000,
      });
      if (
        !["jpeg", "png", "webp"].includes(
          (await source.metadata()).format || "",
        )
      )
        throw Error();
      image =
        "data:image/webp;base64," +
        (await source.rotate().resize(180, 180).webp().toBuffer()).toString(
          "base64",
        );
    } catch {
      return "Usá una foto JPG, PNG o WebP.";
    }
  }
  const ok = await prisma.$transaction(
    async (tx) => {
      const player = await tx.player.findFirst({
        where: { id: playerId, teamId },
      });
      if (!player) return false;
      if (image)
        await tx.playerPortrait.upsert({
          where: { playerId },
          create: { playerId, image },
          update: { image },
        });
      else await tx.playerPortrait.deleteMany({ where: { playerId } });
      await tx.activityLog.create({
        data: {
          userId: user.id,
          message:
            (image ? "Actualizó" : "Quitó") +
            " la foto de " +
            player.firstName +
            " · dorsal " +
            player.jerseyNumber,
        },
      });
      return true;
    },
    { isolationLevel: "Serializable" },
  );
  if (!ok) return "Jugador no disponible.";
  revalidatePath("/admin/mi-equipo");
  revalidatePath("/admin/jugadores");
  return "Foto actualizada.";
}

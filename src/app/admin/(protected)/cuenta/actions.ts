"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAuth } from "@/lib/permissions";
import { verifyPassword, hashPassword, createSession } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import sharp from "sharp";
import { logActivity } from "@/lib/activity";

export type ChangePasswordState = { error?: string; success?: boolean };

const schema = z
  .object({
    currentPassword: z.string().min(1, "Ingresá tu contraseña actual"),
    newPassword: z
      .string()
      .min(8, "La nueva contraseña debe tener al menos 8 caracteres"),
    confirmPassword: z.string().min(1),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Las contraseñas nuevas no coinciden",
    path: ["confirmPassword"],
  });

export async function changeOwnPasswordAction(
  _prevState: ChangePasswordState,
  formData: FormData,
): Promise<ChangePasswordState> {
  const { user, session } = await requireAuth();

  const parsed = schema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos" };
  }

  const valid = await verifyPassword(
    parsed.data.currentPassword,
    user.passwordHash,
  );
  if (!valid) {
    return { error: "La contraseña actual es incorrecta." };
  }

  const passwordHash = await hashPassword(parsed.data.newPassword);
  const [updated] = await prisma.$transaction([
    prisma.user.update({
      where: {
        id: user.id,
        sessionVersion: user.sessionVersion,
        passwordHash: user.passwordHash,
      },
      data: {
        passwordHash,
        mustChangePassword: false,
        sessionVersion: { increment: 1 },
      },
    }),
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
  ]);
  await createSession({ ...session, sessionVersion: updated.sessionVersion });
  revalidatePath("/admin/cuenta");
  await logActivity(
    `${user.firstName} ${user.lastName} cambió su contraseña.`,
    user.id,
  );

  return { success: true };
}

const details = z.object({
  firstName: z.string().trim().min(1).max(60),
  lastName: z.string().trim().min(1).max(60),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z
    .string()
    .trim()
    .max(25)
    .regex(/^(?:\+?[\d ()-]{6,25})?$/),
  city: z.string().trim().max(70),
  bio: z.string().trim().max(220),
});
export async function saveProfile(
  _: ChangePasswordState,
  data: FormData,
): Promise<ChangePasswordState> {
  const { user, session } = await requireAuth();
  const parsed = details.safeParse(Object.fromEntries(data));
  if (!parsed.success)
    return {
      error:
        "Revisá el nombre, el apellido, el correo y el formato del teléfono.",
    };
  const { firstName, lastName, email, phone, city, bio } = parsed.data;
  const changed = email !== user.email.toLowerCase();
  if (
    changed &&
    !(await verifyPassword(
      String(data.get("confirmEmailPassword") || ""),
      user.passwordHash,
    ))
  )
    return { error: "Para cambiar el correo, ingresá tu contraseña actual." };
  let avatar: string | null | undefined = data.has("removePhoto")
    ? null
    : undefined;
  const photo = data.get("photo");
  if (photo instanceof File && photo.size && avatar !== null) {
    if (photo.size > 900000) return { error: "La foto supera los 900 KB." };
    try {
      const img = sharp(Buffer.from(await photo.arrayBuffer()), {
        limitInputPixels: 20000000,
      });
      if (
        !["jpeg", "png", "webp"].includes((await img.metadata()).format || "")
      )
        throw Error();
      avatar =
        "data:image/webp;base64," +
        (
          await img.rotate().resize(256, 256).webp({ quality: 85 }).toBuffer()
        ).toString("base64");
    } catch {
      return { error: "Usá una imagen JPG, PNG o WebP válida." };
    }
  }
  const profile = { city, phone, bio, avatar };
  try {
    const updated = await prisma.user.update({
      where: {
        id: user.id,
        sessionVersion: user.sessionVersion,
        email: user.email,
      },
      data: {
        firstName,
        lastName,
        accountProfile: { upsert: { create: profile, update: profile } },
        ...(changed
          ? {
              email,
              sessionVersion: { increment: 1 },
              passwordResetTokens: { deleteMany: {} },
            }
          : {}),
      },
    });
    await createSession({
      ...session,
      firstName,
      lastName,
      sessionVersion: updated.sessionVersion,
    });
  } catch {
    return {
      error:
        "No se pudo guardar. Revisá que el correo esté disponible y recargá la página.",
    };
  }
  await logActivity(
    changed
      ? "Actualizó su perfil y correo de acceso."
      : "Actualizó su perfil.",
    user.id,
  );
  revalidatePath("/admin", "layout");
  return { success: true };
}

export async function closeOthers(
  _: ChangePasswordState,
  data: FormData,
): Promise<ChangePasswordState> {
  const { session, user } = await requireAuth();
  if (
    !(await verifyPassword(
      String(data.get("password") || ""),
      user.passwordHash,
    ))
  )
    return { error: "Contraseña incorrecta." };
  const u = await prisma.user.update({
    where: { id: user.id, sessionVersion: user.sessionVersion },
    data: { sessionVersion: { increment: 1 } },
  });
  await createSession({ ...session, sessionVersion: u.sessionVersion });
  await logActivity("Cerró las demás sesiones.", user.id);
  revalidatePath("/admin/cuenta");
  return { success: true };
}

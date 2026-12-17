"use server";

import { headers } from "next/headers";
import { consumeFactor } from "@/lib/staff-factor";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { verifyPassword, createSession } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { loginSchema } from "@/lib/validation";
import { consumeAuthAttempt, clearAuthAttempts } from "@/lib/auth-rate-limit";

export type LoginState = { factor?: boolean; error?: string };

export async function loginAction(
  _prevState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    identifier: formData.get("identifier"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Ingresá tu usuario y tu contraseña." };
  }

  const username = parsed.data.identifier.trim().toLowerCase();
  if (username.length > 128)
    return { error: "Usuario o contraseña incorrectos." };
  if (!(await consumeAuthAttempt("staff-login", username, 12, 15 * 60))) {
    return {
      error:
        "Demasiados intentos. Esperá 15 minutos antes de volver a ingresar.",
    };
  }

  const user = await prisma.user.findFirst({
    where: { username },
    include: { role: true, secondFactor: { select: { userId: true } } },
  });

  // Mensaje genérico siempre igual: no revela si el usuario existe, si está
  // inactivo, o si fue la contraseña la que falló.
  const invalidMessage = "Usuario o contraseña incorrectos.";

  if (!user || user.status !== "ACTIVO") {
    return { error: invalidMessage };
  }

  const validPassword = await verifyPassword(
    parsed.data.password,
    user.passwordHash,
  );
  if (!validPassword) {
    return { error: invalidMessage };
  }

  let recoveredUntil: number | undefined;
  if (user.secondFactor) {
    const code = String(formData.get("code") || "").trim();
    if (!code || !(await consumeFactor(user.id, code)))
      return {
        factor: true,
        error: code
          ? "Código incorrecto o ya usado. Ingresá uno nuevo."
          : "Reingresá tus datos con el código del autenticador.",
      };
    if (code.length === 32) recoveredUntil = Date.now() + 600000;
  }
  const ua = (await headers()).get("user-agent") || "";
  const device =
    (/Edg/.test(ua)
      ? "Edge"
      : /Firefox/.test(ua)
        ? "Firefox"
        : /Chrome|CriOS/.test(ua)
          ? "Chrome"
          : /Safari/.test(ua)
            ? "Safari"
            : "Navegador") +
    " · " +
    (/Android/.test(ua)
      ? "Android"
      : /iPhone|iPad/.test(ua)
        ? "iOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Mac OS/.test(ua)
            ? "macOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "Otro");
  await clearAuthAttempts("staff-login", username);
  await createSession({
    sub: user.id,
    recoveredUntil,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role.key,
    sessionVersion: user.sessionVersion,
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(), accessEvents: { create: { device } } },
  });
  await logActivity(
    `${user.firstName} ${user.lastName} inició sesión.`,
    user.id,
  );

  if (recoveredUntil) redirect("/admin/cuenta");
  redirect(
    user.role.key === "DELEGADO" ? "/admin/mi-equipo" : "/admin/dashboard",
  );
}

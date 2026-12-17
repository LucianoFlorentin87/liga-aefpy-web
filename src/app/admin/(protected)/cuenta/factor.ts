"use server";
import QRCode from "qrcode";
import { requireAuth } from "@/lib/permissions";
import { verifyPassword, createSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { consumeAuthAttempt } from "@/lib/auth-rate-limit";
import {
  newSecret,
  recovery,
  recoveryHash,
  encrypt,
  decrypt,
  validStep,
  consumeFactor,
} from "@/lib/staff-factor";
import { revalidatePath } from "next/cache";
export type FactorState = {
  qr?: string;
  secret?: string;
  token?: string;
  backup?: string;
  error?: string;
  done?: string;
};
export async function factorAction(
  prev: FactorState,
  form: FormData,
): Promise<FactorState> {
  const { user, session } = await requireAuth();
  const code = String(form.get("code") || "").trim();
  const enabled = await prisma.staffFactor.findUnique({
    where: { userId: user.id },
  });
  if (!(await consumeAuthAttempt("staff-login", user.username, 12, 900)))
    return { error: "Esperá 15 minutos antes de reintentar." };
  if (
    !(await verifyPassword(
      String(form.get("password") || ""),
      user.passwordHash,
    ))
  )
    return { error: "Contraseña incorrecta." };
  let backup = "",
    secret = "",
    step = -1;
  if (enabled) {
    if (
      !(
        session.recoveredUntil &&
        session.recoveredUntil > Date.now() &&
        !enabled.recovery
      ) &&
      !(await consumeFactor(user.id, code))
    )
      return { error: "Código incorrecto o ya utilizado." };
  } else {
    if (!prev.token) {
      const secret = newSecret();
      return {
        secret,
        qr: await QRCode.toDataURL(
          "otpauth://totp/AEFPY:" +
            encodeURIComponent(user.username) +
            "?secret=" +
            secret +
            "&issuer=AEFPY",
        ),
        token: await encrypt(user.id, secret, true),
      };
    }
    try {
      secret = await decrypt(user.id, prev.token);
    } catch {
      return { error: "Configuración vencida. Volvé a empezar." };
    }
    step = validStep(secret, code);
    if (step < 0)
      return {
        secret,
        token: prev.token,
        error: "Revisá el código e intentá de nuevo.",
      };
    backup = recovery();
  }
  const message = enabled
    ? "Desactivó la verificación en dos pasos."
    : "Activó la verificación en dos pasos.";
  const updated = await prisma.user.update({
    where: { id: user.id, sessionVersion: user.sessionVersion },
    data: {
      sessionVersion: { increment: 1 },
      activityLogs: { create: { message } },
      secondFactor: enabled
        ? { delete: true }
        : {
            create: {
              encrypted: await encrypt(user.id, secret),
              lastStep: step,
              recovery: recoveryHash(backup),
            },
          },
    },
  });
  await createSession({
    ...session,
    recoveredUntil: undefined,
    sessionVersion: updated.sessionVersion,
  });
  revalidatePath("/admin/cuenta");
  return { backup, done: message };
}

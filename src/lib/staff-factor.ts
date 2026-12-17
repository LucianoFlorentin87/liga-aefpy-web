import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { EncryptJWT, jwtDecrypt } from "jose";
import { Secret, TOTP } from "otpauth";
import { prisma } from "./db";
const hash = (v: string) => createHash("sha256").update(v).digest("hex");
function key() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw Error("Falta clave de sesión");
  return createHash("sha256")
    .update("staff-mfa:" + s)
    .digest();
}
export const newSecret = () => new Secret({ size: 20 }).base32;
export const recovery = () => randomBytes(16).toString("hex");
export const recoveryHash = hash;
export function encrypt(userId: string, secret: string, expires = false) {
  const token = new EncryptJWT({ secret })
    .setSubject(userId)
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" });
  if (expires) token.setExpirationTime("10m");
  return token.encrypt(key());
}
export async function decrypt(userId: string, token: string) {
  const { payload } = await jwtDecrypt(token, key(), { subject: userId });
  return String(payload.secret);
}
export function validStep(secret: string, code: string) {
  const timestamp = Date.now();
  if (!/^\d{6}$/.test(code)) return -1;
  const delta = new TOTP({ secret: Secret.fromBase32(secret) }).validate({
    token: code,
    window: 1,
    timestamp,
  });
  return delta === null ? -1 : Math.floor(timestamp / 30000) + delta;
}
export async function consumeFactor(userId: string, code: string) {
  const f = await prisma.staffFactor.findUnique({ where: { userId } });
  if (!f) return false;
  if (f.recovery && hash(code) === f.recovery)
    return !!(
      await prisma.staffFactor.updateMany({
        where: { userId, recovery: f.recovery },
        data: { recovery: "" },
      })
    ).count;
  const step = validStep(await decrypt(userId, f.encrypted), code);
  if (step <= f.lastStep) return false;
  return !!(
    await prisma.staffFactor.updateMany({
      where: { userId, encrypted: f.encrypted, lastStep: { lt: step } },
      data: { lastStep: step },
    })
  ).count;
}

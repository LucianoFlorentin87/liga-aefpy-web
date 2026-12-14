import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFanSession } from "@/lib/fan-auth";
import { FanRegisterForm } from "@/components/FanRegisterForm";
export const metadata: Metadata = { title: "Crear cuenta" };

export default async function FanRegisterPage() {
  const session = await getFanSession();
  if (session) redirect("/fixture");
  return (
    <section className="fan-signup" aria-labelledby="signup-title">
      <div>
        <h1 id="signup-title">Creá tu cuenta de hincha</h1>
        <p>Votá quién gana cada partido de la liga.</p>
        <FanRegisterForm />
        <p>¿Ya tenés cuenta? <Link href="/cuenta/login">Ingresá</Link></p>
      </div>
    </section>
  );
}

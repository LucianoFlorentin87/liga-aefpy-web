import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getFanSession } from "@/lib/fan-auth";
import { FanRegisterForm } from "@/components/FanRegisterForm";
export const metadata: Metadata = { title: "Crear cuenta" };

export default async function FanRegisterPage({searchParams}:{searchParams:Promise<{comunidad?:string}>}) {
  const community=(await searchParams).comunidad==="1";
  const session = await getFanSession();
  if (session) redirect(community?"/comunidad#perfil":"/fixture");
  return (
    <section className="fan-signup" aria-labelledby="signup-title">
      <div>
        <h1 id="signup-title">Creá tu cuenta de hincha</h1>
        <p>{community?"Sumate a la comunidad de eFootball.":"Votá quién gana cada partido de la liga."}</p>
        <FanRegisterForm community={community} />
        <p>¿Ya tenés cuenta? <Link href={community?"/cuenta/login?comunidad=1":"/cuenta/login"}>Ingresá</Link></p>
      </div>
    </section>
  );
}

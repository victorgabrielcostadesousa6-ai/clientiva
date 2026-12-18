import Link from "next/link";
import { criarClienteServidor } from "@/lib/supabase/server";
import { FormCadastro } from "./form";

export default async function Cadastro({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  const { t = "" } = await searchParams;
  const supabase = await criarClienteServidor();
  const { data } = t ? await supabase.rpc("convite_info", { p_token: t }) : { data: null };
  const info = data as { email: string; papel: string; empresa: string; codigo: string } | null;
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <div className="w-full max-w-sm rounded-2xl border border-champanhe/40 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold">Clientiva</h1>
        {info ? (
          <>
            <p className="mb-6 mt-1 text-sm text-bronze">Você foi convidado para <b>{info.empresa}</b> como {info.papel}. Crie sua senha para entrar. O código da empresa para o login é <b className="font-mono tracking-widest">{info.codigo}</b>.</p>
            <FormCadastro token={t} email={info.email} />
          </>
        ) : (
          <>
            <p className="mb-4 mt-1 text-sm text-bronze">O cadastro é só por convite.</p>
            <p className="text-sm">Este link é inválido, já foi usado ou expirou. Peça um novo link ao gestor ou dono da sua empresa.</p>
          </>
        )}
        <p className="mt-4 text-center text-sm"><Link href="/login" className="text-bronze underline">Já tenho conta</Link></p>
        <p className="mt-3 text-center text-xs text-grafite/60">Ao criar o acesso, você aceita os <Link href="/termos" className="underline">Termos</Link> e a <Link href="/privacidade" className="underline">Política de privacidade</Link>.</p>
      </div>
    </main>
  );
}

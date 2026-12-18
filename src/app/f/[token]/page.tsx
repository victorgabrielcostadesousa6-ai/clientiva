import { TEXTO_CONSENTIMENTO } from "@/lib/lgpd";
import { notFound } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { enviarLead } from "./actions";

export const metadata = { title: "Fale com a gente", robots: { index: false } };
const campo = "mb-4 h-11 w-full rounded-[9px] border border-linha bg-white px-3 text-sm outline-none focus:border-champanhe";

export default async function FormularioPublico({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ ok?: string; erro?: string; utm_campaign?: string; utm_source?: string }> }) {
  const { token } = await params;
  const { ok, erro, utm_campaign = "", utm_source = "" } = await searchParams;
  const supabase = await criarClienteServidor();
  const { data: nome } = await supabase.rpc("nome_empresa_formulario", { p_token: token });
  if (!nome) notFound();
  return (
    <main className="mx-auto grid min-h-screen max-w-md content-center px-5 py-10">
      <div className="rounded-2xl border border-linha bg-white p-7 shadow-sm">
        <h1 className="text-2xl font-bold">{nome}</h1>
        {ok ? (
          <p className="mt-4 rounded-lg bg-lavanda px-4 py-3 text-sm text-champanhe">Recebemos seu contato. Em breve falamos com você.</p>
        ) : (
          <>
            <p className="mb-5 mt-1 text-sm text-suave">Deixe seus dados e entraremos em contato.</p>
            {erro && <p className="mb-4 rounded-lg bg-areia px-4 py-2 text-sm text-red-800/90">Não foi possível enviar. Confira o nome e tente de novo.</p>}
            <form action={enviarLead.bind(null, token)}>
              <input name="nome" required maxLength={120} placeholder="Seu nome" className={campo} />
              <input name="telefone" maxLength={30} placeholder="WhatsApp / telefone" className={campo} />
              <input name="email" type="email" maxLength={160} placeholder="E-mail (opcional)" className={campo} />
              <textarea name="mensagem" maxLength={1000} rows={3} placeholder="Como podemos ajudar?" className="mb-4 w-full rounded-[9px] border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe" />
              <label className="mb-4 flex items-start gap-2 text-xs text-grafite/70"><input type="checkbox" name="consentimento" required className="mt-0.5" /><span>{TEXTO_CONSENTIMENTO} <a href="/privacidade" target="_blank" className="underline">Ler política</a></span></label>
              <input type="hidden" name="campanha" value={utm_campaign.slice(0, 120)} />
              <input type="hidden" name="fonte" value={utm_source.slice(0, 60)} />
              <input name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
              <button className="h-11 w-full rounded-[9px] bg-champanhe font-semibold hover:opacity-90">Enviar</button>
            </form>
          </>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-suave">Seus dados são usados só para contato. <a href="/privacidade" className="underline">Privacidade</a></p>
    </main>
  );
}

import { notFound } from "next/navigation";
import Link from "next/link";
import { empresaAtual, linkWhatsapp } from "@/lib/empresa";
import { ContatoForm } from "@/components/contato-form";
import { apagarContato } from "../actions";

export default async function DetalheContato({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, papel } = await empresaAtual();
  // O RLS devolve vazio se o contato for de outra empresa.
  const { data: contato } = await supabase.from("contatos").select("*").eq("id", id).maybeSingle();
  if (!contato) notFound();
  const { data: origens } = await supabase.from("origens").select("id, nome").order("nome");
  const wa = linkWhatsapp(contato.telefone);
  return (
    <>
      <Link href="/contatos" className="text-sm text-bronze underline">← Contatos</Link>
      <div className="mb-6 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-4xl font-semibold">{contato.nome}</h1>
        {wa && <a href={wa} target="_blank" rel="noreferrer" className="rounded-lg bg-salvia px-3 py-1.5 text-sm text-grafite hover:opacity-90">Chamar no WhatsApp</a>}
      </div>
      <ContatoForm contato={contato} origens={origens ?? []} />
      {(papel === "dono" || papel === "gestor") && (
        <form action={apagarContato.bind(null, id)} className="mt-8">
          <button className="text-sm text-red-800/80 underline">Apagar contato</button>
        </form>
      )}
    </>
  );
}

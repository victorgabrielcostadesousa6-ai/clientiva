import { redirect } from "next/navigation";
import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { NegocioForm } from "@/components/negocio-form";
import { apagarNegocio, fecharNegocio } from "../actions";
import { MOTIVOS_PERDA } from "@/lib/motivos";

export default async function EditarNegocio({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await empresaAtual();
  // O RLS devolve vazio se o negócio for de outra empresa.
  const { data: n } = await supabase.from("negocios").select("id, titulo, contato_id, produto_id, valor, etapa_id, data_prevista, status, motivo_perda").eq("id", id).maybeSingle();
  if (!n) redirect("/funil?aviso=nao-encontrado");
  const [c, p, e, f] = await Promise.all([
    supabase.from("contatos").select("id, nome").order("nome"),
    supabase.from("produtos").select("id, nome, valor_padrao").order("nome"),
    supabase.from("etapas_funil").select("id, nome, funil_id").order("ordem"),
    supabase.from("funis").select("id, nome").order("ordem"),
  ]);
  const funis = f.data ?? [];
  const etapas = funis.flatMap((fu) => (e.data ?? []).filter((x) => x.funil_id === fu.id).map((x) => ({ id: x.id, nome: funis.length > 1 ? `${fu.nome} · ${x.nome}` : x.nome })));
  return (
    <>
      <Link href="/funil" className="text-sm text-bronze underline">← Funil</Link>
      <h1 className="mb-6 mt-2 text-[29px] font-bold">Editar negócio</h1>
      <NegocioForm negocio={{ ...n, valor: Number(n.valor) }} contatos={c.data ?? []} produtos={p.data ?? []} etapas={etapas} />
      <p className="mt-6"><Link href={`/funil/${id}/orcamento`} className="text-sm font-semibold text-bronze underline">Orçamento deste negócio</Link></p>
      <div className="mt-4 max-w-xl rounded-[13px] border border-linha bg-card p-5">
        <h2 className="mb-1 text-base font-semibold">Fechar negócio</h2>
        {n.status === "perdido" && n.motivo_perda && <p className="mb-3 text-sm text-suave">Motivo da perda: {n.motivo_perda}</p>}
        <div className="flex flex-wrap items-end gap-3">
          <form action={fecharNegocio.bind(null, id, "ganho")}><button className="h-10 rounded-[9px] bg-salvia px-4 text-sm font-semibold text-white hover:opacity-90">Marcar como ganho</button></form>
          <form action={fecharNegocio.bind(null, id, "perdido")} className="flex flex-wrap gap-2">
            <select name="motivo" defaultValue={n.motivo_perda ?? ""} className="h-10 rounded-[9px] border border-linha bg-white px-3 text-sm">
              <option value="">Motivo da perda…</option>
              {MOTIVOS_PERDA.map((m) => <option key={m}>{m}</option>)}
            </select>
            <button className="h-10 rounded-[9px] border border-linha bg-white px-4 text-sm font-semibold hover:bg-areia">Marcar como perdido</button>
          </form>
        </div>
      </div>
      <form action={apagarNegocio.bind(null, id)} className="mt-6"><button className="text-sm text-red-800/80 underline">Excluir negócio</button></form>
    </>
  );
}

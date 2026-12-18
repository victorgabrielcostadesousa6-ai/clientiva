import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { salvarFiltro, apagarFiltro } from "@/app/(app)/filtros-actions";

// Atalhos de filtros salvos por usuário. "consulta" é a parte depois do ? da tela.
export async function FiltrosSalvos({ tela, consulta }: { tela: "contatos" | "funil"; consulta: string }) {
  const { supabase } = await empresaAtual();
  const { data } = await supabase.from("filtros_salvos").select("id, nome, consulta").eq("tela", tela).order("criado_em");
  const ativo = consulta.replace(/^visao=quadro&?/, "");
  if (!data?.length && !ativo) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 text-[13px]">
      {data?.map((f) => (
        <span key={f.id} className="flex items-center overflow-hidden rounded-full border border-linha bg-white">
          <Link href={`/${tela}?${f.consulta}`} className="px-3 py-1 font-semibold hover:bg-areia">{f.nome}</Link>
          <form action={apagarFiltro.bind(null, tela, f.id)}><button title="Apagar filtro" className="px-2 py-1 text-suave hover:bg-areia">×</button></form>
        </span>
      ))}
      {ativo && (
        <form action={salvarFiltro.bind(null, tela)} className="flex items-center gap-1.5">
          <input type="hidden" name="consulta" value={consulta} />
          <input name="nome" required maxLength={40} placeholder="Salvar este filtro como…" className="h-8 w-48 rounded-full border border-linha bg-white px-3 text-[13px]" />
          <button className="text-bronze underline">salvar</button>
        </form>
      )}
    </div>
  );
}

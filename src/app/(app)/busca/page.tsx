import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { formatarDataHora } from "@/lib/datas";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

// Busca global: contatos, negócios e tarefas. O RLS garante que só aparece o que é da empresa do usuário.
export default async function Busca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const { supabase } = await empresaAtual();
  const termo = q.replace(/[%,()]/g, " ").trim();
  const [c, n, t] = termo
    ? await Promise.all([
        supabase.from("contatos").select("id, nome, telefone, email, status").or(`nome.ilike.%${termo}%,telefone.ilike.%${termo}%,email.ilike.%${termo}%,observacoes.ilike.%${termo}%`).limit(20),
        supabase.from("negocios").select("id, titulo, valor, status, contatos(nome)").ilike("titulo", `%${termo}%`).limit(20),
        supabase.from("tarefas").select("id, titulo, data_hora, concluida, contato_id").ilike("titulo", `%${termo}%`).limit(20),
      ])
    : [{ data: [] }, { data: [] }, { data: [] }];
  const vazio = !c.data?.length && !n.data?.length && !t.data?.length;
  const lista = "mb-8 max-w-2xl divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]";
  return (
    <>
      <h1 className="mb-4 text-3xl font-semibold">Busca</h1>
      <form className="mb-6 flex max-w-2xl gap-2">
        <input name="q" defaultValue={q} autoFocus placeholder="Nome, telefone, e-mail, negócio ou tarefa" className="flex-1 rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe" />
        <button className="rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite">Buscar</button>
      </form>
      {termo && vazio && <p className="text-sm text-grafite/70">Nada encontrado para “{termo}”.</p>}
      {!!c.data?.length && (<><h2 className="mb-2 text-base font-semibold">Contatos</h2><ul className={lista}>
        {c.data.map((x) => <li key={x.id}><Link href={`/contatos/${x.id}`} className="block px-4 py-3 text-sm hover:bg-areia/50"><span className="font-medium">{x.nome}</span> <span className="text-grafite/70">· {[x.telefone, x.email, x.status].filter(Boolean).join(" · ")}</span></Link></li>)}
      </ul></>)}
      {!!n.data?.length && (<><h2 className="mb-2 text-base font-semibold">Negócios</h2><ul className={lista}>
        {n.data.map((x) => <li key={x.id}><Link href="/funil" className="block px-4 py-3 text-sm hover:bg-areia/50"><span className="font-medium">{x.titulo}</span> <span className="text-grafite/70">· {(x.contatos as unknown as { nome: string } | null)?.nome} · {moeda(Number(x.valor))} · {x.status}</span></Link></li>)}
      </ul></>)}
      {!!t.data?.length && (<><h2 className="mb-2 text-base font-semibold">Tarefas</h2><ul className={lista}>
        {t.data.map((x) => <li key={x.id} className="px-4 py-3 text-sm">{x.contato_id ? <Link href={`/contatos/${x.contato_id}`} className="font-medium underline">{x.titulo}</Link> : <span className="font-medium">{x.titulo}</span>} <span className="text-grafite/70">· {formatarDataHora(x.data_hora)}{x.concluida ? " · concluída" : ""}</span></li>)}
      </ul></>)}
    </>
  );
}

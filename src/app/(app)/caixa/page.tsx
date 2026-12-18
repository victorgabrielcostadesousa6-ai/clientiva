import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { novaConversaEmail } from "./actions";

const canais: Record<string, string> = { chat: "Chat do site", email: "E-mail", whatsapp: "WhatsApp" };
const quando = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default async function Caixa({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s = "abertas" } = await searchParams;
  const { supabase, papel } = await empresaAtual();
  const status = s === "encerradas" ? "encerrada" : "aberta";
  const [{ data: conversas }, { data: membros }, { data: contatos }] = await Promise.all([
    supabase.from("conversas").select("id, canal, assunto, responsavel_id, nao_lida, ultima_msg_em, contatos(nome)").eq("status", status).order("ultima_msg_em", { ascending: false }).limit(200),
    supabase.from("membros").select("usuario_id, nome, papel"),
    supabase.from("contatos").select("id, nome").order("nome").limit(1000),
  ]);
  const nomes = new Map((membros ?? []).map((m) => [m.usuario_id, m.nome ?? m.papel]));
  const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";
  return (
    <>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[29px] font-bold leading-tight">Caixa de entrada</h1><p className="mt-1 text-suave">Conversas do chat do site e e-mails, num lugar só. {papel === "vendedor" ? "Você vê as conversas atribuídas a você." : "Atribua e transfira entre a equipe."}</p></div>
        <div className="flex gap-2 text-[13px] font-semibold">
          <Link href="/caixa" className={`rounded-full border px-4 py-1.5 ${status === "aberta" ? "border-champanhe bg-champanhe text-white" : "border-linha bg-white"}`}>Abertas</Link>
          <Link href="/caixa?s=encerradas" className={`rounded-full border px-4 py-1.5 ${status === "encerrada" ? "border-champanhe bg-champanhe text-white" : "border-linha bg-white"}`}>Encerradas</Link>
        </div>
      </div>
      <div className="overflow-x-auto rounded-[13px] border border-linha bg-card">
        <ul className="divide-y divide-linha">
          {conversas?.map((c) => (
            <li key={c.id}>
              <Link href={`/caixa/${c.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-[18px] py-3.5 hover:bg-areia/50">
                <span className={`h-2 w-2 shrink-0 rounded-full ${c.nao_lida ? "bg-champanhe" : "bg-transparent"}`} />
                <b className="min-w-40 flex-1 text-sm">{c.assunto ?? "Conversa"}</b>
                <span className="text-sm text-suave">{(c.contatos as unknown as { nome: string } | null)?.nome ?? "Sem contato"}</span>
                <span className="rounded-md bg-areia px-2 py-0.5 text-xs">{canais[c.canal]}</span>
                <span className="text-xs text-suave">{c.responsavel_id ? nomes.get(c.responsavel_id) ?? "-" : "Sem responsável"}</span>
                <span className="text-xs tabular-nums text-suave">{quando(c.ultima_msg_em)}</span>
              </Link>
            </li>
          ))}
        </ul>
        {!conversas?.length && <p className="p-6 text-sm text-suave">Nenhuma conversa {status === "aberta" ? "aberta" : "encerrada"}. Instale o chat no seu site em Configurações para receber mensagens aqui.</p>}
      </div>
      <details className="mt-6 max-w-2xl rounded-[13px] border border-linha bg-card p-4">
        <summary className="cursor-pointer text-sm font-semibold">Registrar um e-mail recebido</summary>
        <form action={novaConversaEmail} className="mt-3 grid gap-2">
          <select name="contato_id" className={caixa}><option value="">Contato (opcional)</option>{contatos?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
          <input name="assunto" placeholder="Assunto do e-mail" maxLength={160} className={caixa} />
          <textarea name="texto" required rows={4} maxLength={2000} placeholder="Cole aqui o texto recebido" className="rounded-lg border border-linha bg-white px-3 py-2 text-sm" />
          <button className="h-9 w-fit rounded-lg bg-champanhe px-4 text-sm font-semibold">Registrar na caixa</button>
        </form>
        <p className="mt-2 text-xs text-suave">A leitura automática de e-mails e o WhatsApp oficial entram depois, usando esta mesma caixa.</p>
      </details>
    </>
  );
}

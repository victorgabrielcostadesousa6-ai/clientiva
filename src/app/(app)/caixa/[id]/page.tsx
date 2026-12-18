import { notFound } from "next/navigation";
import Link from "next/link";
import { empresaAtual } from "@/lib/empresa";
import { responder, registrarEntrada, transferir, alterarStatus, assumir } from "../actions";

const quando = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Cuiaba", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

export default async function Conversa({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, usuarioId, papel } = await empresaAtual();
  // O RLS devolve vazio para conversa de outra empresa ou de outro vendedor.
  const { data: c } = await supabase.from("conversas").select("id, canal, assunto, status, responsavel_id, nao_lida, contato_id, contatos(nome, email, telefone)").eq("id", id).maybeSingle();
  if (!c) notFound();
  if (c.nao_lida) await supabase.from("conversas").update({ nao_lida: false }).eq("id", id);
  const [{ data: msgs }, { data: membros }] = await Promise.all([
    supabase.from("mensagens").select("id, direcao, texto, criado_em").eq("conversa_id", id).order("criado_em"),
    supabase.from("membros").select("usuario_id, nome, papel"),
  ]);
  const ct = c.contatos as unknown as { nome: string; email: string | null; telefone: string | null } | null;
  const ultimaEntrada = [...(msgs ?? [])].reverse().find((m) => m.direcao === "entrada")?.texto ?? "";
  const mailto = c.canal === "email" && ct?.email ? `mailto:${ct.email}?subject=${encodeURIComponent("Re: " + (c.assunto ?? ""))}` : null;
  const wa = ct?.telefone ? `https://wa.me/${ct.telefone.replace(/\D/g, "").replace(/^(\d{10,11})$/, "55$1")}` : null;
  const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";
  return (
    <>
      <Link href="/caixa" className="text-sm text-bronze underline">← Caixa de entrada</Link>
      <div className="mb-4 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{c.assunto ?? "Conversa"}</h1>
        {ct && c.contato_id && <Link href={`/contatos/${c.contato_id}`} className="text-sm text-bronze underline">{ct.nome}</Link>}
        {wa && <a href={wa} target="_blank" rel="noreferrer" className="rounded-lg bg-salvia px-3 py-1 text-sm text-grafite">WhatsApp</a>}
        {mailto && <a href={mailto} className="rounded-lg border border-linha bg-white px-3 py-1 text-sm">Responder por e-mail</a>}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-3 rounded-[13px] border border-linha bg-card px-4 py-3 text-sm">
        <form action={transferir.bind(null, id)} className="flex items-center gap-2">
          <label>Atendente:</label>
          <select name="responsavel" defaultValue={c.responsavel_id ?? ""} className={caixa}>
            <option value="">Sem responsável</option>
            {membros?.map((m) => <option key={m.usuario_id} value={m.usuario_id}>{m.nome ?? m.papel}{m.usuario_id === usuarioId ? " (eu)" : ""}</option>)}
          </select>
          <button className="text-bronze underline">transferir</button>
        </form>
        {c.responsavel_id !== usuarioId && papel !== "vendedor" && <form action={assumir.bind(null, id)}><button className="text-bronze underline">assumir para mim</button></form>}
        <form action={alterarStatus.bind(null, id, c.status === "aberta" ? "encerrada" : "aberta")} className="ml-auto"><button className="rounded-lg border border-linha bg-white px-3 py-1.5 font-semibold hover:bg-areia">{c.status === "aberta" ? "Encerrar conversa" : "Reabrir"}</button></form>
      </div>
      <div className="mb-4 max-w-3xl space-y-2 rounded-[13px] border border-linha bg-card p-4">
        {msgs?.map((m) => (
          <div key={m.id} className={`flex ${m.direcao === "saida" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${m.direcao === "saida" ? "bg-champanhe text-white" : "bg-areia"}`}>
              <p className="whitespace-pre-wrap">{m.texto}</p><p className="mt-1 text-[11px] opacity-70">{quando(m.criado_em)}</p>
            </div>
          </div>
        ))}
      </div>
      <form action={responder.bind(null, id)} className="flex max-w-3xl gap-2">
        <textarea name="texto" required rows={2} maxLength={2000} placeholder={c.canal === "chat" ? "Responder no chat do site" : "Registrar a resposta enviada"} className="flex-1 rounded-lg border border-linha bg-white px-3 py-2 text-sm" />
        <button className="h-fit rounded-lg bg-champanhe px-5 py-2.5 text-sm font-semibold">Enviar</button>
      </form>
      {c.canal !== "chat" && (
        <form action={registrarEntrada.bind(null, id)} className="mt-3 flex max-w-3xl gap-2">
          <input name="texto" required maxLength={2000} placeholder="Registrar nova mensagem recebida" defaultValue="" className="h-9 flex-1 rounded-lg border border-linha bg-white px-3 text-sm" />
          <button className="h-9 rounded-lg border border-linha bg-white px-4 text-sm font-semibold hover:bg-areia">Registrar</button>
        </form>
      )}
      {ultimaEntrada && null}
    </>
  );
}

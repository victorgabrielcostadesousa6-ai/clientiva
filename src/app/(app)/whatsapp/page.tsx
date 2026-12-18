import { empresaAtual } from "@/lib/empresa";
import { redirect } from "next/navigation";
import { salvarAgente, adicionarRegra, apagarRegra } from "./actions";

export default async function Agente() {
  const { supabase, papel } = await empresaAtual();
  if (papel !== "dono") redirect("/");
  const [{ data: cfg }, { data: regras }, { data: modelos }] = await Promise.all([
    supabase.from("agente_whatsapp").select("*").maybeSingle(),
    supabase.from("agente_regras").select("id, gatilho, modelo_id, modelos_mensagem(titulo)").order("criado_em"),
    supabase.from("modelos_mensagem").select("id, titulo, tipo").order("titulo"),
  ]);
  const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">Agente de WhatsApp</h1>
      <p className="mb-5 mt-1 max-w-2xl rounded-lg bg-areia px-3 py-2 text-sm">Estrutura pronta. As respostas só serão enviadas quando houver a conta oficial do WhatsApp (Meta) e a IA conectadas. Até lá, nada é enviado.</p>
      <form action={salvarAgente} className="mb-8 grid max-w-xl gap-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="ativo" defaultChecked={cfg?.ativo ?? false} /> Agente ligado (quando a conta existir)</label>
        <label>Saudação ao primeiro contato
          <select name="saudacao_id" defaultValue={cfg?.saudacao_id ?? ""} className={`${caixa} mt-1 w-full`}><option value="">Nenhuma</option>{modelos?.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}</select>
        </label>
        <div className="flex gap-3"><label>Atende a partir das<input name="hora_inicio" type="number" min={0} max={23} defaultValue={cfg?.hora_inicio ?? 8} className={`${caixa} mt-1 block w-24`} /></label><label>até às<input name="hora_fim" type="number" min={1} max={24} defaultValue={cfg?.hora_fim ?? 18} className={`${caixa} mt-1 block w-24`} /></label></div>
        <label>Resposta fora do horário<textarea name="fora_horario" rows={3} maxLength={500} defaultValue={cfg?.fora_horario ?? ""} placeholder="Recebemos sua mensagem e respondemos no próximo horário comercial." className="mt-1 w-full rounded-lg border border-linha bg-white px-3 py-2" /></label>
        <button className="h-9 w-fit rounded-lg bg-champanhe px-4 font-semibold">Salvar</button>
      </form>
      <h2 className="mb-3 text-base font-semibold">Respostas automáticas por palavra</h2>
      <ul className="mb-3 max-w-xl divide-y divide-linha rounded-[13px] border border-linha bg-card">
        {regras?.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-2 px-4 py-2 text-sm"><span>Se a mensagem tiver <b>{r.gatilho}</b>, responder “{(r.modelos_mensagem as unknown as { titulo: string } | null)?.titulo}”</span>
            <form action={apagarRegra.bind(null, r.id)}><button className="text-xs text-red-800/80 underline">remover</button></form></li>
        ))}
        {!regras?.length && <li className="px-4 py-3 text-sm text-suave">Nenhuma regra ainda.</li>}
      </ul>
      <form action={adicionarRegra} className="flex max-w-xl flex-wrap gap-2">
        <input name="gatilho" required maxLength={60} placeholder="Palavra (ex.: preço)" className={caixa} />
        <select name="modelo_id" required className={caixa}><option value="">Responder com…</option>{modelos?.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}</select>
        <button className="h-9 rounded-lg border border-linha bg-white px-4 text-sm font-semibold hover:bg-areia">Adicionar regra</button>
      </form>
    </>
  );
}

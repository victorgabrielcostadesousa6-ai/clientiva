import { empresaAtual } from "@/lib/empresa";
import { redirect } from "next/navigation";
import { salvarAgente, adicionarRegra, apagarRegra, salvarCanal, simularMensagem } from "./actions";

export default async function Agente() {
  const { supabase, papel } = await empresaAtual();
  if (papel !== "dono") redirect("/voltar");
  const [{ data: canal }, { data: cfg }, { data: regras }, { data: modelos }] = await Promise.all([
    supabase.from("whatsapp_canais").select("modo, phone_number_id, waba_id, numero, ativo").maybeSingle(),
    supabase.from("agente_whatsapp").select("*").maybeSingle(),
    supabase.from("agente_regras").select("id, gatilho, modelo_id, modelos_mensagem(titulo)").order("criado_em"),
    supabase.from("modelos_mensagem").select("id, titulo, tipo").order("titulo"),
  ]);
  const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">WhatsApp</h1>
      <p className="mb-5 mt-1 max-w-2xl text-sm text-suave">As conversas chegam na Caixa de entrada, viram contato (lead) com histórico, e o vendedor responde de dentro do sistema.</p>

      <h2 className="mb-2 text-base font-semibold">Conexão</h2>
      <div className="mb-3 max-w-xl rounded-lg bg-areia px-3 py-2 text-sm">
        {(canal?.modo ?? "simulado") === "simulado"
          ? "Modo de teste: nada sai para o WhatsApp de verdade. Você pode simular mensagens de clientes abaixo e responder na Caixa de entrada."
          : "Modo oficial: as mensagens passam pela conta WhatsApp Business (Meta)."}
      </div>
      <form action={salvarCanal} className="mb-3 grid max-w-xl gap-3 text-sm">
        <label>Modo
          <select name="modo" defaultValue={canal?.modo ?? "simulado"} className={`${caixa} mt-1 w-full`}><option value="simulado">Teste (simulado)</option><option value="meta">Oficial (Meta)</option></select>
        </label>
        <label>Número exibido (ex.: +55 65 99999-0000)<input name="numero" defaultValue={canal?.numero ?? ""} maxLength={30} className={`${caixa} mt-1 w-full`} /></label>
        <label>ID do número de telefone (Meta)<input name="phone_number_id" defaultValue={canal?.phone_number_id ?? ""} inputMode="numeric" className={`${caixa} mt-1 w-full`} /></label>
        <label>ID da conta WhatsApp Business (Meta)<input name="waba_id" defaultValue={canal?.waba_id ?? ""} inputMode="numeric" className={`${caixa} mt-1 w-full`} /></label>
        <label>Token de acesso permanente (Meta)<input name="token" type="password" autoComplete="off" placeholder="Deixe vazio para manter o atual" className={`${caixa} mt-1 w-full`} /></label>
        <button className="h-9 w-fit rounded-lg bg-champanhe px-4 font-semibold">Salvar conexão</button>
      </form>
      <details className="mb-8 max-w-xl rounded-[13px] border border-linha bg-card p-4 text-sm">
        <summary className="cursor-pointer font-semibold">O que falta para ligar o WhatsApp oficial</summary>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-suave">
          <li>Conta Meta Business verificada (com o CNPJ e os dados da empresa).</li>
          <li>App no Meta for Developers com o produto WhatsApp, e um número de telefone novo (que não esteja no WhatsApp comum).</li>
          <li>Token permanente de usuário do sistema, o ID do número e o ID da conta, colocados acima.</li>
          <li>Webhook apontando para <code>/api/whatsapp</code> neste endereço, com o token de verificação.</li>
          <li>Modelos de mensagem aprovados pela Meta (para falar com cliente depois de 24 horas).</li>
        </ol>
      </details>

      <h2 className="mb-2 text-base font-semibold">Simular uma mensagem de cliente</h2>
      <form action={simularMensagem} className="mb-8 flex max-w-xl flex-wrap gap-2">
        <input name="nome" required maxLength={120} placeholder="Nome do cliente" className={caixa} />
        <input name="telefone" required maxLength={30} placeholder="Telefone com DDD" className={caixa} />
        <input name="texto" required maxLength={1000} placeholder="Mensagem" className={`${caixa} min-w-60 flex-1`} />
        <button className="h-9 rounded-lg border border-linha bg-white px-4 text-sm font-semibold hover:bg-areia" disabled={(canal?.modo ?? "simulado") !== "simulado"}>Simular</button>
      </form>

      <h2 className="mb-2 text-base font-semibold">Agente automático</h2>
      <p className="mb-3 max-w-2xl rounded-lg bg-areia px-3 py-2 text-sm">As respostas automáticas só serão enviadas quando o WhatsApp oficial e a IA estiverem conectados. Até lá, nada é enviado.</p>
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

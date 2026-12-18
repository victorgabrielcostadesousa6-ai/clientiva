import { empresaAtual } from "@/lib/empresa";
import { MensagemAcoes } from "@/components/mensagem-acoes";
import { preencher, MESES } from "@/lib/mensagens";
import { salvarModelo, apagarModelo } from "./actions";

const grupos = [{ t: "abordagem", n: "Abordagem" }, { t: "data", n: "Datas comemorativas" }, { t: "aniversario", n: "Aniversários" }];

export default async function Mensagens({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const { supabase, usuarioId, empresaNome, papel } = await empresaAtual();
  const gerencia = papel === "dono" || papel === "gestor";
  const [{ data: modelos }, { data: contatos }, { data: eu }] = await Promise.all([
    supabase.from("modelos_mensagem").select("id, tipo, titulo, texto, mes, dia").order("mes", { nullsFirst: true }).order("dia").order("criado_em"),
    supabase.from("contatos").select("id, nome, telefone").order("nome").limit(1000),
    supabase.from("membros").select("nome").eq("usuario_id", usuarioId).limit(1).maybeSingle(),
  ]);
  const contato = contatos?.find((x) => x.id === c);
  const v = { nome: contato?.nome ?? "", empresa: empresaNome, vendedor: eu?.nome ?? "" };
  const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";
  const hoje = new Date();
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">Mensagens prontas</h1>
      <p className="mb-5 mt-1 max-w-2xl text-suave">Escolha um contato para preencher {"{nome}"}, {"{empresa}"} e {"{vendedor}"} automaticamente, depois copie ou abra no WhatsApp.</p>
      {papel === "dono" && <p className="mb-4 text-sm"><a href="/whatsapp" className="text-bronze underline">Configurar o agente de WhatsApp (respostas automáticas)</a></p>}
      <form className="mb-6 flex flex-wrap items-center gap-2">
        <select name="c" defaultValue={c ?? ""} className={caixa}><option value="">Sem contato (modelo cru)</option>{contatos?.map((x) => <option key={x.id} value={x.id}>{x.nome}</option>)}</select>
        <button className="h-9 rounded-lg border border-linha bg-white px-4 text-sm font-semibold hover:bg-areia">Preencher</button>
      </form>
      {grupos.map((g) => (
        <section key={g.t} className="mb-8">
          <h2 className="mb-3 text-base font-semibold">{g.n}</h2>
          <ul className="space-y-3">
            {modelos?.filter((m) => m.tipo === g.t).map((m) => {
              const texto = preencher(m.texto, v);
              const proxima = m.tipo === "data" && m.mes && m.dia && m.mes === hoje.getMonth() + 1 && m.dia === hoje.getDate();
              return (
                <li key={m.id} className="rounded-[13px] border border-linha bg-card p-4">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-sm"><b>{m.titulo}</b>
                    {m.tipo === "data" && m.mes && m.dia && <span className="rounded-md bg-areia px-2 py-0.5 text-xs">{m.dia} de {MESES[m.mes - 1]}</span>}
                    {proxima && <span className="rounded-md bg-salvia px-2 py-0.5 text-xs font-semibold text-grafite">É hoje</span>}
                  </div>
                  <p className="mb-3 whitespace-pre-wrap text-sm text-suave">{texto}</p>
                  <MensagemAcoes texto={texto} telefone={contato?.telefone ?? null} />
                  {gerencia && (
                    <details className="mt-3 text-sm">
                      <summary className="cursor-pointer text-bronze underline">Editar</summary>
                      <form action={salvarModelo.bind(null, m.id)} className="mt-2 grid gap-2">
                        <input type="hidden" name="tipo" value={m.tipo} />
                        <input name="titulo" defaultValue={m.titulo} maxLength={60} required className={caixa} />
                        {m.tipo === "data" && <div className="flex gap-2"><input name="dia" type="number" min={1} max={31} defaultValue={m.dia ?? ""} placeholder="Dia" className={`${caixa} w-24`} /><input name="mes" type="number" min={1} max={12} defaultValue={m.mes ?? ""} placeholder="Mês" className={`${caixa} w-24`} /></div>}
                        <textarea name="texto" defaultValue={m.texto} rows={3} maxLength={1000} required className="rounded-lg border border-linha bg-white px-3 py-2 text-sm" />
                        <div className="flex gap-3"><button className="h-9 rounded-lg bg-champanhe px-4 text-sm font-semibold">Salvar</button></div>
                      </form>
                      <form action={apagarModelo.bind(null, m.id)}><button className="mt-1 text-xs text-red-800/80 underline">Apagar esta mensagem</button></form>
                    </details>
                  )}
                </li>
              );
            })}
          </ul>
          {gerencia && (
            <details className="mt-3 max-w-2xl rounded-[13px] border border-linha bg-card p-3 text-sm">
              <summary className="cursor-pointer font-semibold">Nova mensagem</summary>
              <form action={salvarModelo.bind(null, null)} className="mt-2 grid gap-2">
                <input type="hidden" name="tipo" value={g.t} />
                <input name="titulo" placeholder="Título" maxLength={60} required className={caixa} />
                {g.t === "data" && <div className="flex gap-2"><input name="dia" type="number" min={1} max={31} placeholder="Dia" className={`${caixa} w-24`} /><input name="mes" type="number" min={1} max={12} placeholder="Mês" className={`${caixa} w-24`} /></div>}
                <textarea name="texto" rows={3} maxLength={1000} required placeholder="Use {nome}, {empresa} e {vendedor}" className="rounded-lg border border-linha bg-white px-3 py-2 text-sm" />
                <button className="h-9 w-fit rounded-lg bg-champanhe px-4 text-sm font-semibold">Adicionar</button>
              </form>
            </details>
          )}
        </section>
      ))}
    </>
  );
}

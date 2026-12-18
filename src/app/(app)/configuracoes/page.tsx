import { InstalarApp } from "@/components/instalar-app";
import { AtivarPush } from "@/components/ativar-push";
import { salvarPreferencias } from "../notificacoes-actions";
import { TIPOS_NOTIF } from "@/lib/notif-tipos";
import { empresaAtual } from "@/lib/empresa";
import { cookies, headers } from "next/headers";
import * as a from "./actions";
import { definirTema } from "../tema-actions";
import { mesAtual } from "@/lib/datas";
import { desativarMfa } from "../../mfa/actions";
import Link from "next/link";
import { Logo, LOGOS } from "@/components/logo";

const caixa = "rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe";
const botao = "rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite hover:opacity-90";
const lista = "mb-3 max-w-2xl divide-y divide-linha rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]";
const link = "text-xs text-red-800/80 underline";
const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function Configuracoes({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const { supabase, papel, empresaId, empresaNome, financeiro, logo } = await empresaAtual();
  const dono = papel === "dono";
  const gerencia = dono || papel === "gestor";

  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const mfaAtivo = aal?.nextLevel === "aal2";
  const { data: emp } = empresaId ? await supabase.from("empresas").select("regras_lead, rodizio, automacoes").eq("id", empresaId).maybeSingle() : { data: null };
  const rl = (emp?.regras_lead ?? { quente: 50, morno: 20, meia_vida_dias: 14, pontos: { ligacao: 15, reuniao: 25, mensagem: 10, nota: 3 } }) as { quente: number; morno: number; meia_vida_dias: number; pontos: Record<string, number> };
  const escuro = (await cookies()).get("tema")?.value === "escuro";
  const cab = await headers();
  const origemSite = `${cab.get("x-forwarded-proto") ?? "https"}://${cab.get("host")}`;
  const mesISO = mesAtual().inicio.toISOString().slice(0, 7) + "-01";
  const [{ data: empForm }, { data: metas }, { data: campos }] = await Promise.all([
    dono && empresaId ? supabase.from("empresas").select("token_formulario, codigo").eq("id", empresaId).maybeSingle() : Promise.resolve({ data: null }),
    gerencia ? supabase.from("metas").select("usuario_id, valor").eq("mes", mesISO) : Promise.resolve({ data: [] }),
    supabase.from("campos_personalizados").select("id, nome, tipo").order("ordem"),
  ]);
  const { data: pref } = await supabase.from("preferencias_notif").select("desativados, push").maybeSingle();
  const { data: segredos } = dono && empresaId ? await supabase.from("empresa_segredos").select("webhook_url, webhook_segredo").eq("empresa_id", empresaId).maybeSingle() : { data: null };
  const [{ data: produtos }, { data: etapas }, { data: funis }, { data: origens }, { data: membros }, { data: convites }] = await Promise.all([
    supabase.from("produtos").select("id, nome, valor_padrao").order("nome"),
    supabase.from("etapas_funil").select("id, nome, tipo, funil_id, tarefa_titulo, tarefa_dias, probabilidade, cor").order("ordem"),
    supabase.from("funis").select("id, nome").order("ordem"),
    supabase.from("origens").select("id, nome").order("nome"),
    supabase.from("membros").select("usuario_id, nome, papel").order("criado_em"),
    dono ? supabase.from("convites").select("id, email, papel, aceito").order("criado_em", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);

  return (
    <>
      <h1 className="mb-6 text-3xl font-semibold">Configurações</h1>
      {erro && <p className="mb-4 max-w-2xl rounded-lg bg-areia px-4 py-2 text-sm text-red-800/90">{erro}</p>}

      <section className="mb-10">
        <h2 className="mb-3 text-base font-semibold">Aparência</h2>
        <form action={definirTema.bind(null, escuro ? "claro" : "escuro")} className="flex max-w-2xl items-center gap-3">
          <button className={botao}>{escuro ? "Voltar ao modo claro" : "Ativar modo escuro"}</button>
          <span className="text-sm text-bronze">Tema atual: {escuro ? "escuro" : "claro"} (salvo na sua conta)</span>
        </form>
      </section>

      <section className="mb-10">
        <h2 className="mb-1 text-base font-semibold">Notificações</h2>
        <p className="mb-3 max-w-2xl text-sm text-suave">Receba avisos de leads quentes, tarefas e vendas no sino e, se quiser, direto no computador. Vale só para a sua conta.</p>
        <AtivarPush chavePublica={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ""} />
        <form action={salvarPreferencias} className="max-w-2xl">
          <label className="mb-2 flex items-center gap-2 text-sm"><input type="checkbox" name="push" defaultChecked={pref?.push ?? true} /> Mostrar também como aviso do computador</label>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {Object.entries(TIPOS_NOTIF).map(([t, nome]) => (
              <label key={t} className="flex items-center gap-2 text-sm"><input type="checkbox" name="tipo" value={t} defaultChecked={!(pref?.desativados ?? []).includes(t)} /> {nome}</label>
            ))}
          </div>
          <button className={`${botao} mt-3`}>Salvar avisos</button>
        </form>
      </section>

      {dono && empresaId && segredos && (
        <section className="mb-10">
          <h2 className="mb-1 text-base font-semibold">Webhook de saída</h2>
          <p className="mb-3 max-w-2xl text-sm text-suave">Envie novos leads e negócios ganhos ou perdidos para outra ferramenta (Zapier, Make, n8n, planilha). Cole o link https:// que ela fornecer. Cada envio leva o cabeçalho X-Clientiva-Segredo para você conferir a origem.</p>
          <form action={a.salvarWebhook} className="flex max-w-2xl flex-wrap gap-2">
            <input name="url" type="url" defaultValue={segredos.webhook_url ?? ""} placeholder="https://hooks.exemplo.com/..." className={`${caixa} min-w-64 flex-1`} />
            <button className={botao}>Salvar</button>
          </form>
          <p className="mt-2 text-xs text-suave">Segredo: <code className="rounded bg-areia px-1.5 py-0.5">{segredos.webhook_segredo}</code> · Eventos: lead_novo, negocio_ganho, negocio_perdido</p>
        </section>
      )}

      {dono && empresaId && (
        <section className="mb-10">
          <h2 className="mb-1 text-base font-semibold">Automações prontas</h2>
          <p className="mb-3 max-w-2xl text-sm text-suave">Ligue o que quiser. O Clientiva cria as tarefas e avisos sozinho, sem você precisar lembrar.</p>
          <form action={a.salvarAutomacoes} className="max-w-2xl space-y-2 text-sm">
            <label className="flex items-start gap-2"><input type="checkbox" name="rodizio" defaultChecked={!!emp?.rodizio} className="mt-1" /><span><b>Rodízio de leads.</b> Contatos que chegam sem responsável (formulário do site) vão para os vendedores, um de cada vez.</span></label>
            <label className="flex items-start gap-2"><input type="checkbox" name="followup" defaultChecked={!!(emp?.automacoes as Record<string, boolean> | null)?.followup} className="mt-1" /><span><b>Follow-up.</b> Lead parado há 3 dias sem tarefa ganha uma tarefa para retomar a conversa.</span></label>
            <label className="flex items-start gap-2"><input type="checkbox" name="reativacao" defaultChecked={!!(emp?.automacoes as Record<string, boolean> | null)?.reativacao} className="mt-1" /><span><b>Reativação de clientes.</b> Cliente sem contato há 30, 60 ou 90 dias ganha uma tarefa para reativar.</span></label>
            <label className="flex items-start gap-2"><input type="checkbox" name="aniversario" defaultChecked={!!(emp?.automacoes as Record<string, boolean> | null)?.aniversario} className="mt-1" /><span><b>Aniversário.</b> Aviso no dia do aniversário do contato (preencha a data no cadastro).</span></label>
            <button className={botao}>Salvar automações</button>
          </form>
        </section>
      )}

      {dono && empresaId && (
        <section className="mb-10">
          <h2 className="mb-1 text-base font-semibold">Radar de leads quentes e frios</h2>
          <p className="mb-3 max-w-2xl text-sm text-suave">Cada ligação, reunião, mensagem ou nota soma pontos ao contato. Os pontos perdem metade a cada período de esfriamento. Ajuste ao ritmo de venda da sua empresa.</p>
          <form action={a.salvarRegrasLead} className="grid max-w-2xl gap-3 sm:grid-cols-4">
            {[["quente", "Quente a partir de", rl.quente], ["morno", "Morno a partir de", rl.morno], ["meia_vida_dias", "Esfria pela metade em (dias)", rl.meia_vida_dias], ["p_ligacao", "Pontos por ligação", rl.pontos.ligacao], ["p_reuniao", "Pontos por reunião", rl.pontos.reuniao], ["p_mensagem", "Pontos por mensagem", rl.pontos.mensagem], ["p_nota", "Pontos por nota", rl.pontos.nota]].map(([nome, rotulo, v]) => (
              <label key={nome as string} className="text-xs text-suave">{rotulo}<input name={nome as string} type="number" min="0" step="1" defaultValue={v as number} className={`${caixa} mt-1 w-full`} /></label>
            ))}
            <div className="flex items-end"><button className={botao}>Salvar regras</button></div>
          </form>
        </section>
      )}

      {dono && empresaId && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Logo no menu</h2>
          <form action={a.salvarLogo} className="max-w-2xl">
            <div className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {LOGOS.map((l) => (
                <label key={l.id} className="cursor-pointer">
                  <input type="radio" name="logo" value={l.id} defaultChecked={(logo ?? "original") === l.id} className="peer sr-only" />
                  <span className="block rounded-xl border border-linha bg-[#211a1b] p-3 text-center peer-checked:border-champanhe peer-checked:ring-2 peer-checked:ring-champanhe peer-focus-visible:ring-2">
                    <span className="flex h-10 items-center justify-center"><Logo tipo={l.id === "original" ? null : l.id} className="h-8" /></span>
                    <span className="mt-1 block text-xs text-[#dac8c4]">{l.nome}</span>
                  </span>
                </label>
              ))}
            </div>
            <button className={botao}>Salvar logo</button>
          </form>
        </section>
      )}

      {dono && empresaId && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Empresa</h2>
          <form action={a.salvarEmpresa} className="flex max-w-2xl gap-2">
            <input name="nome" defaultValue={empresaNome} required className={`${caixa} flex-1`} />
            <button className={botao}>Salvar</button>
          </form>
        </section>
      )}

      {dono && empresaId && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Módulo financeiro</h2>
          <p className="mb-2 max-w-2xl text-sm text-grafite/70">Receitas e despesas simples, visíveis só para dono e gestor.</p>
          <form action={a.alternarFinanceiro}>
            <input type="hidden" name="ativo" value={financeiro ? "0" : "1"} />
            <button className={botao}>{financeiro ? "Desativar financeiro" : "Ativar financeiro"}</button>
            <span className="ml-3 text-sm text-bronze">{financeiro ? "Ativo" : "Desativado"}</span>
          </form>
        </section>
      )}

      <section className="mb-10">
        <h2 className="mb-3 text-base font-semibold">Verificação em duas etapas</h2>
        <p className="mb-2 max-w-2xl text-sm text-suave">{mfaAtivo ? "Ativada: ao entrar, você confirma também com a biometria/PIN do aparelho ou com o código do aplicativo autenticador." : "Proteja a sua conta com a biometria/PIN do aparelho ou um código do celular, além da senha."}</p>
        {mfaAtivo ? (papel === "dono" ? <p className="text-xs text-suave">Obrigatória para o dono da empresa.</p> : <form action={desativarMfa}><button className={link}>Desativar</button></form>) : <Link href="/mfa" className={botao + " inline-block"}>Ativar verificação</Link>}
      </section>

      <section className="mb-10">
        <h2 className="mb-3 text-base font-semibold">Aplicativo no celular</h2>
        <p className="mb-2 max-w-2xl text-sm text-suave">Instale a Clientiva na tela inicial do celular ou do computador, sem loja de aplicativos. Se o botão não aparecer, abra o menu do navegador e escolha instalar ou adicionar à tela inicial.</p>
        <InstalarApp />
      </section>

      {dono && empForm?.codigo && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Código de acesso da empresa</h2>
          <p className="mb-2 max-w-2xl text-sm text-suave">Todos da equipe digitam este código na tela de login, junto com e-mail e senha. Passe o código só para quem trabalha com você.</p>
          <p className="select-all font-mono text-2xl font-bold tracking-widest">{empForm.codigo}</p>
        </section>
      )}

      {dono && empForm?.token_formulario && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Formulário de captação de leads</h2>
          <p className="mb-2 max-w-2xl text-sm text-suave">Coloque este link na bio do Instagram, no site ou no WhatsApp. Quem preencher vira um lead na sua lista de contatos, com a origem “Formulário”.</p>
          <input readOnly value={`${origemSite}/f/${empForm.token_formulario}`} className={`${caixa} mb-2 w-full max-w-2xl`} />
          <form action={a.renovarTokenFormulario}><button className="text-xs text-red-800/80 underline">Gerar novo link (o antigo para de funcionar)</button></form>
        </section>
      )}

      {dono && empForm?.token_formulario && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Chat no seu site</h2>
          <p className="mb-2 max-w-2xl text-sm text-suave">Cole esta linha no código do seu site, antes de fechar a tag body. Aparece um botão de chat; quem escrever vira lead e a conversa chega na Caixa de entrada.</p>
          <textarea readOnly rows={2} value={`<script src="${origemSite}/widget.js" data-token="${empForm.token_formulario}" defer></script>`} className={`${caixa} mb-2 w-full max-w-2xl font-mono text-xs`} />
          <p className="text-xs text-suave">Usa o mesmo token do formulário: se você gerar um novo link acima, atualize esta linha no site.</p>
        </section>
      )}

      {gerencia && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Metas do mês</h2>
          <ul className={lista}>
            {membros?.map((m) => {
              const meta = metas?.find((x) => x.usuario_id === m.usuario_id);
              return (
                <li key={m.usuario_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm">
                  <span>{m.nome ?? "Sem nome"}</span>
                  <form action={a.salvarMeta.bind(null, m.usuario_id)} className="flex gap-2">
                    <input name="valor" inputMode="decimal" defaultValue={meta ? String(Number(meta.valor)).replace(".", ",") : ""} placeholder="Meta em R$" className={`${caixa} w-36`} />
                    <button className="text-xs text-bronze underline">salvar</button>
                  </form>
                </li>
              );
            })}
          </ul>
          <p className="max-w-2xl text-xs text-suave">A meta aparece no Painel como barra de progresso do valor vendido no mês.</p>
        </section>
      )}

      <section className="mb-10">
        <h2 className="mb-3 text-base font-semibold">Campos personalizados dos contatos</h2>
        <ul className={lista}>
          {!campos?.length && <li className="px-4 py-3 text-sm text-suave">Nenhum campo criado. Crie campos como “Aniversário” ou “Cidade”.</li>}
          {campos?.map((c) => (
            <li key={c.id} className="flex items-center justify-between px-4 py-2 text-sm">
              <span>{c.nome} <span className="text-suave">({c.tipo})</span></span>
              {dono && <form action={a.apagarCampo.bind(null, c.id)}><button className={link}>apagar</button></form>}
            </li>
          ))}
        </ul>
        {dono && (
          <form action={a.adicionarCampo} className="flex max-w-2xl flex-wrap gap-2">
            <input name="nome" required placeholder="Nome do campo" className={`${caixa} min-w-48 flex-1`} />
            <select name="tipo" className={caixa}><option value="texto">texto</option><option value="numero">número</option><option value="data">data</option></select>
            <button className={botao}>Adicionar</button>
          </form>
        )}
      </section>

      {dono && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Equipe</h2>
          <ul className={lista}>
            {membros?.map((m) => (
              <li key={m.usuario_id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
                <span>{m.nome ?? "Sem nome"} · <span className="text-bronze">{m.papel}</span></span>
                {m.papel !== "dono" && (
                  <span className="flex items-center gap-3">
                    <form action={a.mudarPapel.bind(null, m.usuario_id)} className="flex gap-1">
                      <select name="papel" defaultValue={m.papel} className={caixa}>
                        <option value="gestor">gestor</option><option value="vendedor">vendedor</option>
                      </select>
                      <button className="text-xs text-bronze underline">salvar</button>
                    </form>
                    <form action={a.removerMembro.bind(null, m.usuario_id)}><button className={link}>remover</button></form>
                  </span>
                )}
              </li>
            ))}
          </ul>
          {!!convites?.length && (
            <ul className={lista}>
              {convites.map((c) => (
                <li key={c.id} className="flex items-center justify-between px-4 py-2 text-sm">
                  <span>{c.email} · {c.papel} · <span className="text-grafite/60">{c.aceito ? "aceito" : "pendente"}</span></span>
                  {!c.aceito && <form action={a.cancelarConvite.bind(null, c.id)}><button className={link}>cancelar</button></form>}
                </li>
              ))}
            </ul>
          )}
          <form action={a.convidar} className="flex max-w-2xl flex-wrap gap-2">
            <input name="email" type="email" required placeholder="E-mail da pessoa" className={`${caixa} min-w-56 flex-1`} />
            <select name="papel" className={caixa}><option value="vendedor">vendedor</option><option value="gestor">gestor</option></select>
            <button className={botao}>Convidar</button>
          </form>
          <p className="mt-2 max-w-2xl text-xs text-grafite/70">A pessoa convidada acessa a tela “Recebi um convite” (/cadastro) com este e-mail e entra direto na empresa.</p>
        </section>
      )}

      {dono && (
        <section className="mb-10">
          <h2 className="mb-1 text-base font-semibold">Funis de venda</h2>
          <p className="mb-3 max-w-2xl text-sm text-suave">Crie um funil para cada tipo de venda (ex.: vendas, pós-venda, parcerias) ou comece de um modelo pronto para o seu segmento.</p>
          {funis?.map((fu) => (
            <div key={fu.id} className="mb-5">
              <div className="mb-2 flex flex-wrap items-center gap-3">
                <form action={a.renomearFunil.bind(null, fu.id)} className="flex gap-2">
                  <input name="nome" defaultValue={fu.nome} className={`${caixa} font-semibold`} />
                  <button className="text-xs text-bronze underline">renomear</button>
                </form>
                {(funis?.length ?? 0) > 1 && <form action={a.apagarFunil.bind(null, fu.id)}><button className={link}>apagar funil</button></form>}
              </div>
              <ul className={lista}>
                {etapas?.filter((e) => e.funil_id === fu.id).map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 text-sm">
                    <form action={a.renomearEtapa.bind(null, e.id)} className="flex gap-2">
                      <input name="nome" defaultValue={e.nome} className={caixa} />
                      <button className="text-xs text-bronze underline">renomear</button>
                      {e.tipo !== "aberta" && <span className="self-center text-xs text-grafite/60">({e.tipo})</span>}
                    </form>
                    {e.tipo === "aberta" && (
                      <form action={a.salvarProbabilidade.bind(null, e.id)} className="flex w-full items-center gap-2 text-xs text-suave">
                        Chance de fechar a venda nesta etapa:
                        <input name="prob" type="number" min="0" max="100" defaultValue={e.probabilidade} className={`${caixa} w-16 !py-1`} /> %
                        <button className="text-bronze underline">salvar</button>
                      </form>
                    )}
                    <form action={a.salvarCorEtapa.bind(null, e.id)} className="flex w-full items-center gap-2 text-xs text-suave">
                      Cor da etapa:
                      <input name="cor" type="color" defaultValue={e.cor ?? "#781f3e"} className="h-7 w-10 cursor-pointer rounded border border-linha bg-white" />
                      <button className="text-bronze underline">salvar</button>
                      {e.cor && <button name="padrao" value="1" className="text-suave underline">voltar ao padrão</button>}
                    </form>
                    <form action={a.salvarTarefaAuto.bind(null, e.id)} className="flex w-full flex-wrap items-center gap-2 text-xs text-suave">
                      Ao entrar nesta etapa, criar tarefa:
                      <input name="titulo" defaultValue={e.tarefa_titulo ?? ""} placeholder="(nenhuma) ex.: Ligar para o cliente" className={`${caixa} min-w-48 flex-1 !py-1`} />
                      em <input name="dias" type="number" min="0" max="365" defaultValue={e.tarefa_dias ?? 1} className={`${caixa} w-16 !py-1`} /> dia(s)
                      <button className="text-bronze underline">salvar</button>
                    </form>
                    <span className="flex gap-3">
                      <form action={a.moverEtapa.bind(null, e.id, -1)}><button className="text-xs underline">subir</button></form>
                      <form action={a.moverEtapa.bind(null, e.id, 1)}><button className="text-xs underline">descer</button></form>
                      <form action={a.apagarEtapa.bind(null, e.id)}><button className={link}>apagar</button></form>
                    </span>
                  </li>
                ))}
              </ul>
              <form action={a.adicionarEtapa} className="flex max-w-2xl flex-wrap gap-2">
                <input type="hidden" name="funil_id" value={fu.id} />
                <input name="nome" required placeholder="Nova etapa" className={`${caixa} min-w-48 flex-1`} />
                <select name="tipo" className={caixa}><option value="aberta">em andamento</option><option value="ganho">ganho</option><option value="perdido">perdido</option></select>
                <button className={botao}>Adicionar</button>
              </form>
            </div>
          ))}
          <form action={a.criarFunil} className="mt-6 flex max-w-2xl flex-wrap items-end gap-2 rounded-xl border border-dashed border-linha p-4">
            <label className="text-xs text-suave">Novo funil<input name="nome" required placeholder="Ex.: Pós-venda" className={`${caixa} mt-1 block w-48`} /></label>
            <label className="text-xs text-suave">Modelo<select name="modelo" className={`${caixa} mt-1 block`}>
              <option value="vazio">Em branco (Novo, Ganho, Perdido)</option><option value="servicos">Serviços e consultoria</option><option value="imobiliaria">Imobiliária</option>
              <option value="clinica">Clínica e saúde</option><option value="loja_online">Loja online</option><option value="infoproduto">Infoproduto e cursos</option>
            </select></label>
            <button className={botao}>Criar funil</button>
          </form>
        </section>
      )}

      {dono && (
        <section className="mb-10">
          <h2 className="mb-3 text-base font-semibold">Origens dos contatos</h2>
          <ul className={lista}>
            {origens?.map((o) => (
              <li key={o.id} className="flex items-center justify-between px-4 py-2 text-sm">
                <span>{o.nome}</span>
                <form action={a.apagarOrigem.bind(null, o.id)}><button className={link}>apagar</button></form>
              </li>
            ))}
          </ul>
          <form action={a.adicionarOrigem} className="flex max-w-2xl gap-2">
            <input name="nome" required placeholder="Nova origem" className={`${caixa} flex-1`} />
            <button className={botao}>Adicionar</button>
          </form>
        </section>
      )}

      <section>
        <h2 className="mb-3 text-base font-semibold">Produtos e serviços</h2>
        <ul className={lista}>
          {!produtos?.length && <li className="px-4 py-3 text-sm text-grafite/70">Nenhum produto cadastrado.</li>}
          {produtos?.map((p) => (
            <li key={p.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <span>{p.nome} · {moeda(Number(p.valor_padrao))}</span>
              {gerencia && <form action={a.apagarProduto.bind(null, p.id)}><button className={link}>apagar</button></form>}
            </li>
          ))}
        </ul>
        {gerencia && (
          <form action={a.adicionarProduto} className="flex max-w-2xl flex-wrap gap-2">
            <input name="nome" required placeholder="Nome do produto" className={`${caixa} min-w-48 flex-1`} />
            <input name="valor" placeholder="Valor padrão" inputMode="decimal" className={`${caixa} w-36`} />
            <button className={botao}>Adicionar</button>
          </form>
        )}
      </section>
    </>
  );
}

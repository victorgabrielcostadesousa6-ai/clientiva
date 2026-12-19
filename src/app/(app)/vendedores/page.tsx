import Link from "next/link";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { mesAtual } from "@/lib/datas";
import { CopiarLink } from "@/components/copiar-link";
import { SenhaProvisoria } from "@/components/senha-provisoria";
import { convidarVendedor, cancelarConviteV, mudarPapelV, removerVendedor, salvarMetaV } from "./actions";

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default async function Vendedores() {
  const { supabase, papel } = await empresaAtual();
  if (papel !== "dono" && papel !== "gestor") redirect("/voltar");
  const dono = papel === "dono";
  const gerencia = true;
  const { inicio, fim, nome } = mesAtual();
  const { data: emp } = await supabase.from("empresas").select("codigo").maybeSingle();
  const mesISO = inicio.toISOString().slice(0, 7) + "-01";
  const [{ data: membros }, { data: metas }, { data: ganhos }, { data: abertos }, { data: convites }] = await Promise.all([
    supabase.from("membros").select("usuario_id, nome, papel").order("criado_em"),
    supabase.from("metas").select("usuario_id, valor").eq("mes", mesISO),
    supabase.from("negocios").select("responsavel_id, valor").eq("status", "ganho").gte("fechado_em", inicio.toISOString()).lt("fechado_em", fim.toISOString()).limit(5000),
    supabase.from("negocios").select("responsavel_id").eq("status", "aberto").limit(5000),
    gerencia ? supabase.from("convites").select("id, email, papel, aceito, token, expira_em").order("criado_em", { ascending: false }).limit(30) : Promise.resolve({ data: [] as { id: string; email: string; papel: string; aceito: boolean; token: string; expira_em: string }[] }),
  ]);
  const caixa = "h-9 rounded-lg border border-linha bg-white px-3 text-sm";
  const lista = membros?.filter((m) => m.papel !== "dono" || true) ?? [];
  return (
    <>
      <h1 className="text-[29px] font-bold leading-tight">Vendedores</h1>
      <p className="mb-6 mt-1 max-w-2xl text-suave">Cadastro da equipe, meta de {nome} e acesso ao painel de cada um.</p>
      {emp?.codigo && <p className="mb-5 rounded-lg bg-areia px-3 py-2 text-sm">Código da empresa para o login: <b className="select-all font-mono text-base tracking-widest">{emp.codigo}</b>. Passe junto com o link do convite.</p>}
      <ul className="mb-8 space-y-3">
        {lista.map((m) => {
          const vendido = (ganhos ?? []).filter((n) => n.responsavel_id === m.usuario_id).reduce((s, n) => s + Number(n.valor), 0);
          const emAberto = (abertos ?? []).filter((n) => n.responsavel_id === m.usuario_id).length;
          const meta = Number(metas?.find((x) => x.usuario_id === m.usuario_id)?.valor ?? 0);
          const pct = meta ? Math.min(100, Math.round((vendido / meta) * 100)) : 0;
          return (
            <li key={m.usuario_id} className="rounded-[13px] border border-linha bg-card p-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <b className="text-base">{m.nome ?? "Sem nome"}</b>
                <span className="rounded-md bg-areia px-2 py-0.5 text-xs">{m.papel}</span>
                <span className="text-suave">{emAberto} negócios abertos</span>
                <Link href={`/painel?vendedor=${m.usuario_id}`} className="ml-auto text-bronze underline">Ver painel</Link>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <span>Vendido no mês: <b className="tabular-nums">{moeda(vendido)}</b></span>
                <form action={salvarMetaV.bind(null, m.usuario_id)} className="flex items-center gap-2">
                  <label className="text-suave">Meta</label>
                  <input name="valor" inputMode="decimal" defaultValue={meta ? String(meta).replace(".", ",") : ""} placeholder="R$" className={`${caixa} w-32`} />
                  <button className="text-xs text-bronze underline">salvar</button>
                </form>
              </div>
              {meta > 0 && (
                <div className="mt-3"><div className="h-2 rounded-full bg-areia"><div className="h-2 rounded-full bg-champanhe" style={{ width: `${pct}%` }} /></div><p className="mt-1 text-xs text-suave">{pct}% da meta</p></div>
              )}
              {m.papel !== "dono" && (dono || m.papel === "vendedor") && (
                <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-linha pt-3 text-sm">
                  {dono && <form action={mudarPapelV.bind(null, m.usuario_id)} className="flex gap-1">
                    <select name="papel" defaultValue={m.papel} className={caixa}><option value="vendedor">vendedor</option><option value="gestor">gestor</option></select>
                    <button className="text-xs text-bronze underline">alterar papel</button>
                  </form>}
                  <form action={removerVendedor.bind(null, m.usuario_id)}><button className="text-xs text-red-800/80 underline">remover da equipe (os contatos e negócios dele passam para você)</button></form>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {gerencia && (
        <section className="max-w-2xl">
          <h2 className="mb-3 text-base font-semibold">Cadastrar vendedor</h2>
          <form action={convidarVendedor} className="mb-3 flex flex-wrap gap-2">
            <input name="email" type="email" required placeholder="E-mail da pessoa" className={`${caixa} min-w-56 flex-1`} />
            {dono ? <select name="papel" className={caixa}><option value="vendedor">vendedor</option><option value="gestor">gestor</option></select> : <input type="hidden" name="papel" value="vendedor" />}
            <button className="h-9 rounded-lg bg-champanhe px-4 text-sm font-semibold">Convidar</button>
          </form>
          <p className="mb-3 text-xs text-suave">Sem e-mail por enquanto: copie o link do convite e envie pelo WhatsApp. O link vale 7 dias, serve uma vez só e é preso ao e-mail informado. Ou crie o acesso já com uma senha provisória, que a pessoa troca no primeiro login.</p>
          <SenhaProvisoria dono={dono} />
          {!!convites?.length && (
            <ul className="divide-y divide-linha rounded-[13px] border border-linha bg-card">
              {convites.map((c) => (
                <li key={c.id} className="flex items-center justify-between px-4 py-2 text-sm"><span>{c.email} · {c.papel} · <span className="text-suave">{c.aceito ? "aceito" : new Date(c.expira_em) < new Date() ? "expirado" : "pendente"}</span></span>
                  {!c.aceito && <span className="flex gap-3">{new Date(c.expira_em) > new Date() && <CopiarLink token={c.token} />}<form action={cancelarConviteV.bind(null, c.id)}><button className="text-xs text-red-800/80 underline">cancelar</button></form></span>}</li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
}

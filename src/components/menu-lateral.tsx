"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { Icone } from "@/components/icones";
import { Logo } from "@/components/logo";
import { definirTema } from "@/app/(app)/tema-actions";

type Item = { href: string; nome: string; icone: string };

// Grupo de links com a pílula vinho que desliza até o item ativo
function GrupoNav({ itens, atual, pendentes, fechar, todos }: { itens: Item[]; todos: string[]; atual: string; pendentes: number; fechar: () => void }) {
  const caixa = useRef<HTMLElement>(null);
  const [pos, setPos] = useState<{ y: number; h: number } | null>(null);
  const melhor = todos.filter((h) => (h === "/" ? atual === "/" : atual === h || atual.startsWith(h + "/"))).sort((a, b) => b.length - a.length)[0];
  const ativoHref = itens.some((i) => i.href === melhor) ? melhor : undefined;
  useLayoutEffect(() => {
    const el = caixa.current?.querySelector<HTMLElement>("[data-ativo='true']");
    setPos(el ? { y: el.offsetTop, h: el.offsetHeight } : null);
  }, [ativoHref, atual]);
  return (
    <nav ref={caixa} className="relative grid gap-1">
      <span aria-hidden className="pilula" style={{ transform: `translateY(${pos?.y ?? 0}px)`, height: pos?.h ?? 42, opacity: pos ? 1 : 0 }} />
      {itens.map((i) => {
        const ativo = i.href === ativoHref;
        return (
          <Link key={i.href} href={i.href} onClick={fechar} data-ativo={ativo}
            className={`relative z-[1] flex h-[42px] items-center gap-3 rounded-[9px] px-[13px] text-sm ${ativo ? "font-semibold text-[#fff4e9]" : "font-medium text-[#d8c6c2] hover:bg-white/[0.07] hover:text-[#fff4e9]"}`}>
            <Icone nome={i.icone} className="h-5 w-5" />{i.nome}
            {i.href === "/" && pendentes > 0 && <span className="ml-auto rounded-md bg-white/15 px-2 py-0.5 text-xs text-[#fff4e9]">{pendentes}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

type Secao = { id: string; titulo: string; itens: Item[] };

// Seção recolhível; lembra no navegador quais ficaram fechadas
function SecaoMenu({ secao, atual, pendentes, fechar, todos }: { secao: Secao; todos: string[]; atual: string; pendentes: number; fechar: () => void }) {
  const melhor = todos.filter((h) => (h === "/" ? atual === "/" : atual === h || atual.startsWith(h + "/"))).sort((a, b) => b.length - a.length)[0];
  const temAtivo = secao.itens.some((i) => i.href === melhor);
  const [recolhida, setRecolhida] = useState(false);
  useLayoutEffect(() => { setRecolhida(localStorage.getItem(`menu-${secao.id}`) === "1"); }, [secao.id]);
  const aberta = !recolhida || temAtivo;
  return (
    <div className="mb-4">
      <button type="button" aria-expanded={aberta} onClick={() => { const v = !recolhida; setRecolhida(v); localStorage.setItem(`menu-${secao.id}`, v ? "1" : "0"); }}
        className="mx-[13px] mb-1.5 flex w-[calc(100%-26px)] items-center justify-between text-xs font-medium text-[#bfaaa7] hover:text-[#fff4e9]">
        {secao.titulo}<Icone nome={aberta ? "baixo" : "direita"} className="h-3.5 w-3.5" />
      </button>
      {aberta && <GrupoNav itens={secao.itens} todos={todos} atual={atual} pendentes={pendentes} fechar={fechar} />}
    </div>
  );
}

export function MenuLateral({ empresa, sair, ehAdmin, financeiro, gestao, dono, pendentes, aberto, fechar, escuro, logo }: {
  empresa: string; sair: () => Promise<void>; ehAdmin?: boolean; financeiro?: boolean; gestao?: boolean; dono?: boolean; pendentes: number; aberto: boolean; fechar: () => void; escuro: boolean; logo?: string | null;
}) {
  const atual = usePathname();
  // Ordem de uso: começar o dia, vender, atender, gerir a equipe
  const secoes: Secao[] = [
    { id: "inicio", titulo: "Início", itens: [
      { href: "/", nome: "Hoje", icone: "hoje" },
      { href: "/painel", nome: "Painel", icone: "painel" },
    ] },
    { id: "vendas", titulo: "Vendas", itens: [
      { href: "/funil", nome: "Funil de vendas", icone: "funil" },
      { href: "/metas", nome: "Metas", icone: "alvo" },
      ...(financeiro ? [{ href: "/financeiro", nome: "Financeiro", icone: "financeiro" }] : []),
    ] },
    { id: "relacionamento", titulo: "Relacionamento", itens: [
      { href: "/contatos", nome: "Contatos", icone: "contatos" },
      { href: "/contatos/empresas", nome: "Empresas", icone: "empresa" },
      { href: "/caixa", nome: "Caixa de entrada", icone: "lista" },
      { href: "/mensagens", nome: "Mensagens", icone: "pasta" },
    ] },
    ...(gestao ? [{ id: "equipe", titulo: "Equipe", itens: [
      { href: "/vendedores", nome: "Vendedores", icone: "trofeu" },
      { href: "/equipe/desempenho", nome: "Desempenho", icone: "painel" },
      { href: "/metas/cadastro", nome: "Cadastro de metas", icone: "alvo" },
      { href: "/equipe", nome: "Tarefas da equipe", icone: "calendario" },
      { href: "/relatorios", nome: "Relatórios", icone: "lista" },
    ] }] : []),
  ];
  const rodape: Item[] = [
    { href: "/configuracoes", nome: "Configurações", icone: "config" },
    ...(dono ? [{ href: "/whatsapp", nome: "Agente de WhatsApp", icone: "config" }] : []),
    ...(dono ? [{ href: "/auditoria", nome: "Auditoria", icone: "lista" }] : []),
    ...(ehAdmin ? [{ href: "/admin", nome: "Administração", icone: "admin" }] : []),
  ];
  const todos = [...secoes.flatMap((x) => x.itens), ...rodape].map((i) => i.href);
  return (
    <>
      {aberto && <div onClick={fechar} className="fixed inset-0 z-20 bg-[rgba(33,26,27,.42)] backdrop-blur-[3px] min-[1151px]:hidden" />}
      <aside className={`vidro-menu fixed inset-y-0 left-0 z-30 flex w-[222px] flex-col overflow-auto border-r border-white/10 px-[15px] text-[#fbf5e9] transition-transform duration-[340ms] ease-[var(--ease)] ${aberto ? "translate-x-0" : "max-[1150px]:-translate-x-full"}`}>
        <div className="flex h-[78px] shrink-0 items-center px-2.5 text-[#fbf5e9]"><Logo tipo={logo} /></div>
        <div className="mb-7 mt-2 flex h-[55px] shrink-0 items-center gap-2.5 rounded-[9px] border border-white/10 bg-gradient-to-b from-white/10 to-white/[0.03] px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,.12)]">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-lavanda text-champanhe"><Icone nome="empresa" /></span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{empresa}<small className="block text-xs font-normal text-[#bfaaa7]">Espaço de trabalho</small></span>
        </div>
        {secoes.map((sc) => <SecaoMenu key={sc.id} secao={sc} todos={todos} atual={atual} pendentes={sc.id === "inicio" ? pendentes : 0} fechar={fechar} />)}
        <div className="mt-auto pb-4 pt-6">
          <GrupoNav itens={rodape} todos={todos} atual={atual} pendentes={0} fechar={fechar} />
          <div className="mt-4 flex items-center justify-between border-t border-[#49383b] px-3 pt-4">
            <form action={sair}><button className="text-sm text-[#d8c6c2] hover:text-[#fff4e9]">Sair</button></form>
            <form action={definirTema.bind(null, escuro ? "claro" : "escuro")}>
              <button title={escuro ? "Voltar ao modo claro" : "Ativar modo escuro"} className="flex items-center gap-2 rounded-lg px-2 py-1 text-sm text-[#d8c6c2] hover:bg-white/10 hover:text-[#fff4e9]">
                <Icone nome={escuro ? "sol" : "lua"} />{escuro ? "Claro" : "Escuro"}
              </button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}

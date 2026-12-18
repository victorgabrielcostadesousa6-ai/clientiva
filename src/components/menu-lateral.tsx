"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { Icone } from "@/components/icones";
import { Logo } from "@/components/logo";
import { definirTema } from "@/app/(app)/tema-actions";

type Item = { href: string; nome: string; icone: string };

// Grupo de links com a pílula vinho que desliza até o item ativo
function GrupoNav({ itens, atual, pendentes, fechar }: { itens: Item[]; atual: string; pendentes: number; fechar: () => void }) {
  const caixa = useRef<HTMLElement>(null);
  const [pos, setPos] = useState<{ y: number; h: number } | null>(null);
  const ativoHref = itens.find((i) => (i.href === "/" ? atual === "/" : atual.startsWith(i.href)))?.href;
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

export function MenuLateral({ empresa, sair, ehAdmin, financeiro, gestao, pendentes, aberto, fechar, escuro, logo }: {
  empresa: string; sair: () => Promise<void>; ehAdmin?: boolean; financeiro?: boolean; gestao?: boolean; pendentes: number; aberto: boolean; fechar: () => void; escuro: boolean; logo?: string | null;
}) {
  const atual = usePathname();
  const principal: Item[] = [
    { href: "/", nome: "Hoje", icone: "hoje" },
    { href: "/contatos", nome: "Contatos", icone: "contatos" },
    { href: "/metas", nome: "Metas", icone: "painel" },
    { href: "/caixa", nome: "Caixa de entrada", icone: "contatos" },
    { href: "/mensagens", nome: "Mensagens prontas", icone: "contatos" },
    { href: "/funil", nome: "Funil de vendas", icone: "funil" },
    { href: "/painel", nome: "Painel", icone: "painel" },
    ...(gestao ? [{ href: "/vendedores", nome: "Vendedores", icone: "contatos" }, { href: "/equipe", nome: "Tarefas da equipe", icone: "hoje" }] : []),
    ...(financeiro ? [{ href: "/financeiro", nome: "Financeiro", icone: "financeiro" }] : []),
  ];
  const rodape: Item[] = [
    { href: "/configuracoes", nome: "Configurações", icone: "config" },
    ...(ehAdmin ? [{ href: "/admin", nome: "Administração", icone: "admin" }] : []),
  ];
  return (
    <>
      {aberto && <div onClick={fechar} className="fixed inset-0 z-20 bg-[rgba(33,26,27,.42)] backdrop-blur-[3px] min-[1151px]:hidden" />}
      <aside className={`vidro-menu fixed inset-y-0 left-0 z-30 flex w-[222px] flex-col overflow-auto border-r border-white/10 px-[15px] text-[#fbf5e9] transition-transform duration-[340ms] ease-[var(--ease)] ${aberto ? "translate-x-0" : "max-[1150px]:-translate-x-full"}`}>
        <div className="flex h-[78px] shrink-0 items-center px-2.5 text-[#fbf5e9]"><Logo tipo={logo} /></div>
        <div className="mb-7 mt-2 flex h-[55px] shrink-0 items-center gap-2.5 rounded-[9px] border border-white/10 bg-gradient-to-b from-white/10 to-white/[0.03] px-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,.12)]">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-lavanda text-champanhe"><Icone nome="empresa" /></span>
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{empresa}<small className="block text-xs font-normal text-[#bfaaa7]">Espaço de trabalho</small></span>
        </div>
        <p className="mx-[13px] mb-2.5 text-xs font-medium text-[#bfaaa7]">Menu principal</p>
        <GrupoNav itens={principal} atual={atual} pendentes={pendentes} fechar={fechar} />
        <div className="mt-auto pb-4 pt-10">
          <GrupoNav itens={rodape} atual={atual} pendentes={0} fechar={fechar} />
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

"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icone } from "@/components/icones";

type Item = { href: string; nome: string; icone: string };

export function MenuLateral({ empresa, sair, ehAdmin, financeiro, pendentes, aberto, fechar }: {
  empresa: string; sair: () => Promise<void>; ehAdmin?: boolean; financeiro?: boolean; pendentes: number; aberto: boolean; fechar: () => void;
}) {
  const atual = usePathname();
  const principal: Item[] = [
    { href: "/", nome: "Hoje", icone: "hoje" },
    { href: "/contatos", nome: "Contatos", icone: "contatos" },
    { href: "/funil", nome: "Funil de vendas", icone: "funil" },
    { href: "/painel", nome: "Painel", icone: "painel" },
    ...(financeiro ? [{ href: "/financeiro", nome: "Financeiro", icone: "financeiro" }] : []),
  ];
  const rodape: Item[] = [
    { href: "/configuracoes", nome: "Configurações", icone: "config" },
    ...(ehAdmin ? [{ href: "/admin", nome: "Administração", icone: "admin" }] : []),
  ];
  const link = (i: Item) => {
    const ativo = i.href === "/" ? atual === "/" : atual.startsWith(i.href);
    return (
      <Link key={i.href} href={i.href} onClick={fechar}
        className={`flex h-11 items-center gap-3 rounded-[9px] px-3 text-sm ${ativo ? "bg-champanhe font-semibold" : "font-medium text-[#dac8c4] hover:bg-[#3a292e] hover:text-[#fff4e9]"}`}>
        <Icone nome={i.icone} className="h-5 w-5" />{i.nome}
        {i.href === "/" && pendentes > 0 && <span className="ml-auto rounded-md bg-[#483337] px-2 py-0.5 text-xs text-[#fff4e9]">{pendentes}</span>}
      </Link>
    );
  };
  return (
    <>
      {aberto && <div onClick={fechar} className="fixed inset-0 z-20 bg-black/40 backdrop-blur-[2px] min-[1151px]:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-30 flex w-[222px] flex-col overflow-auto border-r border-[#3e3032] bg-grafite px-[15px] text-marfim transition-transform ${aberto ? "translate-x-0" : "max-[1150px]:-translate-x-full"}`}>
        <div className="flex h-[78px] shrink-0 items-center gap-2 px-2.5 text-[25px] font-bold tracking-tight">
          <svg viewBox="0 0 36 36" className="h-8 w-8"><path fill="#c97892" d="M34 10A17 17 0 1 0 34 26L26 22A8 8 0 1 1 26 14Z" /><path fill="#ddb4bf" d="M18 13 28 18 18 23 13 18Z" /></svg>
          Clientiva
        </div>
        <div className="mb-7 mt-2 flex h-[55px] shrink-0 items-center gap-2.5 rounded-[9px] border border-[#594348] bg-[#302527] px-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px] bg-lavanda text-champanhe"><Icone nome="empresa" /></span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium">{empresa}<small className="block text-xs font-normal text-[#dac8c4]">Espaço de trabalho</small></span>
        </div>
        <p className="mx-3 mb-3 text-[10.5px] font-bold tracking-[1.3px] text-[#dac8c4]">MENU PRINCIPAL</p>
        <nav className="grid gap-1.5">{principal.map(link)}</nav>
        <div className="mt-auto pb-4 pt-10">
          <nav className="grid gap-1.5">{rodape.map(link)}</nav>
          <form action={sair} className="mt-4 border-t border-[#49383b] px-3 pt-4">
            <button className="text-sm text-[#dac8c4] hover:text-[#fff4e9]">Sair</button>
          </form>
        </div>
      </aside>
    </>
  );
}

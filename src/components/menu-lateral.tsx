"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

// Ícones simples (traço de 1.5px) para cada área
const ic = (d: string) => (
  <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
);
const icones: Record<string, string> = {
  "/": "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  "/contatos": "M16 19v-1a4 4 0 00-4-4H8a4 4 0 00-4 4v1M10 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM20 19v-1a3 3 0 00-2-2.8M16 4.2a3.5 3.5 0 010 6.6",
  "/funil": "M4 5h16l-6 7v6l-4 2v-8L4 5z",
  "/painel": "M4 20V10M10 20V4M16 20v-7M22 20H2",
  "/financeiro": "M12 3v18M16.5 7.5C16 6 14.3 5 12 5c-2.5 0-4 1.2-4 3s1.5 2.6 4 3 4 1.2 4 3-1.5 3-4 3c-2.3 0-4-1-4.5-2.5",
  "/configuracoes": "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
  "/admin": "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z",
  "/busca": "M21 21l-4.3-4.3M10.5 18a7.5 7.5 0 110-15 7.5 7.5 0 010 15z",
};
const itens = [
  { href: "/", nome: "Hoje" },
  { href: "/contatos", nome: "Contatos" },
  { href: "/funil", nome: "Funil" },
  { href: "/painel", nome: "Painel" },
  { href: "/configuracoes", nome: "Configurações" },
];

export function MenuLateral({ empresa, sair, ehAdmin, financeiro }: { empresa: string; sair: () => Promise<void>; ehAdmin?: boolean; financeiro?: boolean }) {
  const atual = usePathname();
  const lista = [...itens.slice(0, 4), ...(financeiro ? [{ href: "/financeiro", nome: "Financeiro" }] : []), ...itens.slice(4), ...(ehAdmin ? [{ href: "/admin", nome: "Administração" }] : [])];
  return (
    <aside className="flex w-60 shrink-0 flex-col bg-grafite p-4 text-marfim max-md:w-full md:sticky md:top-0 md:h-screen">
      <div className="mb-5 flex items-center gap-3 px-1">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-champanhe font-serif text-xl font-bold text-grafite">C</span>
        <div className="min-w-0">
          <p className="font-serif text-xl font-semibold leading-tight">Clientiva</p>
          <p className="truncate text-xs text-marfim/60">{empresa}</p>
        </div>
      </div>
      <form action="/busca" className="relative mb-4 max-md:hidden">
        <span className="pointer-events-none absolute left-3 top-2.5 text-marfim/50">{ic(icones["/busca"])}</span>
        <input name="q" placeholder="Buscar em tudo" className="w-full rounded-lg border border-white/10 bg-white/[0.07] py-2 pl-10 pr-3 text-sm text-marfim placeholder:text-marfim/45 outline-none focus:border-champanhe" />
      </form>
      <nav className="flex flex-1 gap-1 md:flex-col max-md:overflow-x-auto">
        {lista.map((i) => {
          const ativo = i.href === "/" ? atual === "/" : atual.startsWith(i.href);
          return (
            <Link key={i.href} href={i.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm max-md:whitespace-nowrap ${ativo ? "bg-white/10 font-medium text-champanhe" : "text-marfim/75 hover:bg-white/5 hover:text-marfim"}`}>
              {ic(icones[i.href])}{i.nome}
            </Link>
          );
        })}
      </nav>
      <form action={sair} className="border-t border-white/10 pt-3">
        <button className="px-3 text-sm text-marfim/60 hover:text-marfim">Sair</button>
      </form>
    </aside>
  );
}

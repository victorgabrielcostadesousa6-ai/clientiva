"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const itens = [
  { href: "/", nome: "Hoje" },
  { href: "/contatos", nome: "Contatos" },
  { href: "/funil", nome: "Funil" },
  { href: "/painel", nome: "Painel" },
  { href: "/configuracoes", nome: "Configurações" },
];

export function MenuLateral({ empresa, sair, ehAdmin, financeiro }: { empresa: string; sair: () => Promise<void>; ehAdmin?: boolean; financeiro?: boolean }) {
  const atual = usePathname();
  return (
    <aside className="flex w-56 shrink-0 flex-col bg-areia p-4 max-md:w-full">
      <div className="mb-6">
        <p className="font-serif text-2xl font-semibold">Clientiva</p>
        <p className="text-xs text-bronze">{empresa}</p>
      </div>
      <form action="/busca" className="mb-4 max-md:hidden">
        <input name="q" placeholder="Buscar em tudo..." className="w-full rounded-lg border border-marfim bg-marfim/60 px-3 py-2 text-sm outline-none focus:border-champanhe" />
      </form>
      <nav className="flex flex-1 gap-1 md:flex-col max-md:overflow-x-auto">
        {[...itens.slice(0, 4), ...(financeiro ? [{ href: "/financeiro", nome: "Financeiro" }] : []), ...itens.slice(4), ...(ehAdmin ? [{ href: "/admin", nome: "Administração" }] : [])].map((i) => {
          const ativo = i.href === "/" ? atual === "/" : atual.startsWith(i.href);
          return (
            <Link key={i.href} href={i.href}
              className={`rounded-lg px-3 py-2 text-sm ${ativo ? "bg-champanhe font-medium text-grafite" : "hover:bg-marfim"}`}>
              {i.nome}
            </Link>
          );
        })}
      </nav>
      <form action={sair}>
        <button className="mt-4 text-sm text-bronze underline">Sair</button>
      </form>
    </aside>
  );
}

"use client";
// Barra superior: botão do menu, trilha, busca (Ctrl K) e sino de tarefas.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icone } from "@/components/icones";
import { MenuLateral } from "@/components/menu-lateral";

const nomes: Record<string, string> = { "": "Hoje", contatos: "Contatos", funil: "Funil de vendas", painel: "Painel", financeiro: "Financeiro", configuracoes: "Configurações", admin: "Administração", busca: "Busca" };

export function CasaApp({ empresa, sair, ehAdmin, financeiro, pendentes, escuro, children }: {
  escuro: boolean; empresa: string; sair: () => Promise<void>; ehAdmin?: boolean; financeiro?: boolean; pendentes: number; children: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const [recolhido, setRecolhido] = useState(false);
  const [busca, setBusca] = useState(false);
  const [ajuda, setAjuda] = useState(false);
  const caminho = usePathname();
  const router = useRouter();
  const campo = useRef<HTMLInputElement>(null);
  const tela = nomes[caminho.split("/")[1] ?? ""] ?? "Clientiva";

  useEffect(() => {
    let ultimoG = 0;
    const tecla = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setBusca(true); return; }
      if (e.key === "Escape") { setBusca(false); setAjuda(false); return; }
      const alvo = e.target as HTMLElement;
      if (alvo.closest("input, textarea, select, [contenteditable]") || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "?") { setAjuda((a) => !a); return; }
      if (e.key === "/") { e.preventDefault(); setBusca(true); return; }
      // Atalhos em duas teclas: g e depois h/c/f/p/n
      if (e.key === "g") { ultimoG = Date.now(); return; }
      if (Date.now() - ultimoG < 1200) {
        const rota: Record<string, string> = { h: "/", c: "/contatos", f: "/funil", p: "/painel", n: "/funil/novo", k: "/contatos/novo", s: "/configuracoes" };
        if (rota[e.key]) { ultimoG = 0; router.push(rota[e.key]); }
      }
    };
    addEventListener("keydown", tecla);
    return () => removeEventListener("keydown", tecla);
  }, [router]);
  useEffect(() => { if (busca) campo.current?.focus(); }, [busca]);

  function alternar() { if (innerWidth <= 1150) setAberto((a) => !a); else setRecolhido((r) => !r); }
  const lateral = !recolhido;

  return (
    <div className="min-h-screen">
      <div className={recolhido ? "min-[1151px]:hidden" : ""}>
        <MenuLateral empresa={empresa} sair={sair} ehAdmin={ehAdmin} financeiro={financeiro} pendentes={pendentes} escuro={escuro} aberto={aberto} fechar={() => setAberto(false)} />
      </div>
      <div className={lateral ? "min-[1151px]:ml-[222px]" : ""}>
        <header className="sticky top-0 z-10 flex h-[68px] items-center justify-between gap-3 border-b border-linha bg-[#fffaf0] px-[3%]">
          <div className="flex items-center gap-2">
            <button onClick={alternar} aria-label="Alternar menu" className="grid h-8 w-8 place-items-center rounded-lg text-suave hover:bg-areia"><Icone nome="painelLado" /></button>
            <span className="flex items-center gap-1 text-sm text-suave max-sm:hidden">Comercial <Icone nome="direita" className="h-4 w-4" /></span>
            <b className="text-sm">{tela}</b>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setBusca(true)} className="flex h-10 w-[clamp(120px,23vw,360px)] items-center gap-2 rounded-[9px] border border-linha bg-marfim px-3 text-sm text-suave hover:bg-areia">
              <Icone nome="busca" /> <span className="max-sm:hidden">Buscar em tudo</span>
              <kbd className="ml-auto rounded border border-linha bg-white px-1.5 py-0.5 text-[11px] max-sm:hidden">Ctrl K</kbd>
            </button>
            <button onClick={() => setAjuda(true)} aria-label="Atalhos do teclado" title="Atalhos (?)" className="grid h-8 w-8 place-items-center rounded-lg text-suave hover:bg-areia"><Icone nome="ajuda" /></button>
            <Link href="/" aria-label="Tarefas pendentes" title="Tarefas pendentes" className="relative grid h-8 w-8 place-items-center rounded-lg text-suave hover:bg-areia">
              <Icone nome="sino" />{pendentes > 0 && <span className="absolute right-1 top-0.5 h-2 w-2 rounded-full border-2 border-[#fffaf0] bg-[#ec6666] box-content" />}
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-[1680px] px-[3%] pb-12 pt-7 max-sm:px-4">{children}</main>
      </div>
      {ajuda && (
        <div className="fixed inset-0 z-40 grid place-items-start bg-[#0c1c3361] p-4 pt-[12vh] backdrop-blur-[3px]" onClick={() => setAjuda(false)}>
          <div onClick={(e) => e.stopPropagation()} className="mx-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h2 className="mb-4 text-lg font-semibold">Atalhos do teclado</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {[["Ctrl K  ou  /", "Buscar em tudo"], ["g depois h", "Hoje"], ["g depois c", "Contatos"], ["g depois f", "Funil"], ["g depois p", "Painel"], ["g depois n", "Novo negócio"], ["g depois k", "Novo contato"], ["g depois s", "Configurações"], ["?", "Mostrar esta ajuda"], ["Esc", "Fechar janelas"]].map(([t, d]) => (
                <div key={t} className="contents"><dt><kbd className="rounded border border-linha bg-marfim px-1.5 py-0.5 text-xs">{t}</kbd></dt><dd className="text-suave">{d}</dd></div>
              ))}
            </dl>
          </div>
        </div>
      )}
      {busca && (
        <div className="fixed inset-0 z-40 grid place-items-start bg-[#0c1c3361] p-4 pt-[15vh] backdrop-blur-[3px]" onClick={() => setBusca(false)}>
          <form onClick={(e) => e.stopPropagation()} className="mx-auto w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
            onSubmit={(e) => { e.preventDefault(); const q = campo.current?.value.trim(); if (q) { setBusca(false); router.push(`/busca?q=${encodeURIComponent(q)}`); } }}>
            <h2 className="mb-3 text-lg font-semibold">Buscar em tudo</h2>
            <input ref={campo} placeholder="Contatos, negócios ou tarefas" className="h-10 w-full rounded-[9px] border border-linha px-3 text-sm outline-none focus:border-champanhe" />
            <p className="mt-2 text-xs text-suave">Pressione Enter para buscar · Esc para fechar</p>
          </form>
        </div>
      )}
    </div>
  );
}

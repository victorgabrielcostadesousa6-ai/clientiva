"use client";
// Barra superior: botão do menu, trilha, busca (Ctrl K) e sino de tarefas.
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icone } from "@/components/icones";
import { Sino } from "@/components/sino";
import { MenuLateral } from "@/components/menu-lateral";

const nomes: Record<string, string> = { "": "Hoje", contatos: "Contatos", funil: "Funil de vendas", painel: "Painel", financeiro: "Financeiro", caixa: "Caixa de entrada", metas: "Metas", relatorios: "Relatórios", vendedores: "Vendedores", mensagens: "Mensagens prontas", whatsapp: "Agente de WhatsApp", equipe: "Tarefas da equipe", configuracoes: "Configurações", admin: "Administração", busca: "Busca", auditoria: "Auditoria" };

export function CasaApp({ empresa, sair, ehAdmin, financeiro, gestao, dono, pendentes, escuro, logo, children }: {
  escuro: boolean; logo?: string | null; empresa: string; sair: () => Promise<void>; ehAdmin?: boolean; financeiro?: boolean; gestao?: boolean; dono?: boolean; pendentes: number; children: React.ReactNode;
}) {
  const [aberto, setAberto] = useState(false);
  const [recolhido, setRecolhido] = useState(false);
  const [busca, setBusca] = useState(false);
  const [ajuda, setAjuda] = useState(false);
  const caminho = usePathname();
  const router = useRouter();
  const campo = useRef<HTMLInputElement>(null);
  const tela = caminho.startsWith("/equipe/desempenho") ? "Desempenho da equipe" : caminho.startsWith("/metas/cadastro") ? "Cadastro de metas" : nomes[caminho.split("/")[1] ?? ""] ?? "Clientiva";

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
  // Registra o service worker (deixa o app instalável e mostra aviso sem internet)
  useEffect(() => { if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {}); }, []);

  function alternar() { if (innerWidth <= 1150) setAberto((a) => !a); else setRecolhido((r) => !r); }
  const lateral = !recolhido;

  return (
    <div className="min-h-screen">
      <div className={recolhido ? "min-[1151px]:hidden" : ""}>
        <MenuLateral empresa={empresa} sair={sair} ehAdmin={ehAdmin} financeiro={financeiro} gestao={gestao} dono={dono} pendentes={pendentes} escuro={escuro} logo={logo} aberto={aberto} fechar={() => setAberto(false)} />
      </div>
      <div className={lateral ? "min-[1151px]:ml-[222px]" : ""}>
        <header className="vidro-cabecalho cabecalho-entra sticky top-0 z-10 flex h-16 items-center justify-between gap-3 border-b border-white/60 px-[3%] shadow-[inset_0_-1px_0_rgba(120,31,62,.07)]">
          <div className="flex items-center gap-2">
            <button onClick={alternar} aria-label="Alternar menu" className="grid h-8 w-8 place-items-center rounded-lg text-suave hover:bg-areia"><Icone nome="setasDuplas" className={`h-[18px] w-[18px] transition-transform duration-300 ease-[var(--ease)] ${recolhido ? "min-[1151px]:rotate-180" : ""} ${!aberto ? "max-[1150px]:rotate-180" : ""}`} /></button>
            <span className="flex items-center gap-1 text-sm text-suave max-sm:hidden">Comercial <Icone nome="direita" className="h-4 w-4" /></span>
            <b className="text-sm">{tela}</b>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setBusca(true)} className="flex h-10 w-[clamp(120px,23vw,360px)] items-center gap-2 rounded-[9px] border border-linha bg-white px-3 text-sm text-suave">
              <Icone nome="busca" /> <span className="max-sm:hidden">Buscar em tudo</span>
              <kbd className="ml-auto rounded border border-linha bg-white px-1.5 py-0.5 text-[11px] max-sm:hidden">Ctrl K</kbd>
            </button>
            <button onClick={() => setAjuda(true)} aria-label="Atalhos do teclado" title="Atalhos (?)" className="grid h-8 w-8 place-items-center rounded-lg text-suave hover:bg-areia"><Icone nome="ajuda" /></button>
            <Sino pendentes={pendentes} />
          </div>
        </header>
        <main key={caminho} className="pagina mx-auto max-w-[1680px] px-[3%] pb-12 pt-7 max-sm:px-4">{children}</main>
      </div>
      <Janela aberta={ajuda} aoFechar={() => setAjuda(false)} topo="12vh">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-linha bg-card p-6 shadow-2xl">
          <h2 className="mb-4 text-lg font-semibold">Atalhos do teclado</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
            {[["Ctrl K  ou  /", "Buscar em tudo"], ["g depois h", "Hoje"], ["g depois c", "Contatos"], ["g depois f", "Funil"], ["g depois p", "Painel"], ["g depois n", "Novo negócio"], ["g depois k", "Novo contato"], ["g depois s", "Configurações"], ["?", "Mostrar esta ajuda"], ["Esc", "Fechar janelas"]].map(([t, d]) => (
              <div key={t} className="contents"><dt><kbd className="rounded border border-linha bg-marfim px-1.5 py-0.5 text-xs">{t}</kbd></dt><dd className="text-suave">{d}</dd></div>
            ))}
          </dl>
        </div>
      </Janela>
      <Janela aberta={busca} aoFechar={() => setBusca(false)} topo="15vh">
        <form className="mx-auto w-full max-w-md rounded-2xl border border-linha bg-card p-5 shadow-2xl"
          onSubmit={(e) => { e.preventDefault(); const q = campo.current?.value.trim(); if (q) { setBusca(false); router.push(`/busca?q=${encodeURIComponent(q)}`); } }}>
          <h2 className="mb-3 text-lg font-semibold">Buscar em tudo</h2>
          <input ref={campo} autoFocus placeholder="Contatos, negócios ou tarefas" className="h-10 w-full rounded-[9px] border border-linha bg-white px-3 text-sm outline-none focus:border-champanhe" />
          <p className="mt-2 text-xs text-suave">Pressione Enter para buscar · Esc para fechar</p>
        </form>
      </Janela>
    </div>
  );
}

// Janela com entrada e saída animadas
function Janela({ aberta, aoFechar, topo, children }: { aberta: boolean; aoFechar: () => void; topo: string; children: React.ReactNode }) {
  const [montada, setMontada] = useState(aberta);
  const [saindo, setSaindo] = useState(false);
  useEffect(() => {
    if (aberta) { setMontada(true); setSaindo(false); return; }
    if (!montada) return;
    setSaindo(true);
    const t = setTimeout(() => { setMontada(false); setSaindo(false); }, 200);
    return () => clearTimeout(t);
  }, [aberta, montada]);
  if (!montada) return null;
  return (
    <div className={`fixed inset-0 z-40 p-4 bg-[rgba(33,26,27,.42)] backdrop-blur-[3px] ${saindo ? "fundo-sai" : "fundo-entra"}`} style={{ paddingTop: topo }} onClick={aoFechar}>
      <div className={saindo ? "dialogo-sai" : "dialogo-entra"} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

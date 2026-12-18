"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Icone } from "@/components/icones";
import { listarNotificacoes, marcarLida, marcarTodasLidas, type Notif } from "@/app/(app)/notificacoes-actions";

const quando = (iso: string) => {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  return min < 1 ? "agora" : min < 60 ? `há ${min} min` : min < 1440 ? `há ${Math.floor(min / 60)} h` : `há ${Math.floor(min / 1440)} d`;
};

export function Sino({ pendentes }: { pendentes: number }) {
  const [aberto, setAberto] = useState(false);
  const [itens, setItens] = useState<Notif[]>([]);
  const [naoLidas, setNaoLidas] = useState(0);
  const caixa = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const carregar = useCallback(async () => { const r = await listarNotificacoes(); setItens(r.itens); setNaoLidas(r.naoLidas); }, []);
  useEffect(() => { carregar(); const t = setInterval(carregar, 45000); return () => clearInterval(t); }, [carregar]);
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("mousedown", fora); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", fora); document.removeEventListener("keydown", esc); };
  }, [aberto]);

  const total = naoLidas + (naoLidas === 0 && pendentes > 0 ? 0 : 0);
  return (
    <div ref={caixa} className="relative">
      <button onClick={() => { setAberto((a) => !a); if (!aberto) carregar(); }} aria-label="Notificações" title="Notificações" className="relative grid h-8 w-8 place-items-center rounded-lg text-suave hover:bg-areia">
        <Icone nome="sino" />
        {total > 0 && <span className="absolute -right-0.5 -top-0.5 grid min-w-[16px] place-items-center rounded-full bg-[#ec6666] px-1 text-[10px] font-bold leading-4 text-white">{total > 9 ? "9+" : total}</span>}
      </button>
      {aberto && (
        <div className="dialogo-entra absolute right-0 top-10 z-50 w-[min(360px,92vw)] rounded-2xl border border-linha bg-card shadow-2xl">
          <div className="flex items-center justify-between border-b border-linha px-4 py-3">
            <b className="text-sm">Notificações</b>
            {naoLidas > 0 && <button onClick={async () => { await marcarTodasLidas(); carregar(); }} className="text-xs text-bronze underline">marcar todas como lidas</button>}
          </div>
          <ul className="max-h-[60vh] overflow-auto">
            {!itens.length && <li className="px-4 py-8 text-center text-sm text-suave">Nada por aqui ainda. Avisos de leads quentes, tarefas e vendas aparecem neste lugar.</li>}
            {itens.map((n) => (
              <li key={n.id}>
                <button onClick={async () => { setAberto(false); if (!n.lida) await marcarLida(n.id); carregar(); if (n.link) router.push(n.link); }}
                  className={`flex w-full flex-col items-start gap-0.5 border-b border-linha px-4 py-3 text-left text-sm last:border-0 hover:bg-areia/60 ${n.lida ? "opacity-60" : ""}`}>
                  <span className="flex w-full items-center justify-between gap-2"><b className="truncate">{n.titulo}</b>{!n.lida && <span className="h-2 w-2 shrink-0 rounded-full bg-champanhe" />}</span>
                  {n.corpo && <span className="text-suave">{n.corpo}</span>}
                  <span className="text-[11px] text-suave/80">{quando(n.criado_em)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

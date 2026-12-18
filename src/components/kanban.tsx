"use client";
// Quadro Kanban: arraste um cartão para outra coluna para mudar a etapa.
import { useLayoutEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { moverNegocio } from "@/app/(app)/funil/actions";
import { moeda } from "@/components/metricas";
import { Temperatura } from "@/components/temperatura";
import { Icone } from "@/components/icones";

type Etapa = { id: string; nome: string; tipo: string; cor: string };
export type NegocioCartao = { id: string; titulo: string; valor: number; etapa_id: string; contato: string | null; tag: string | null; prazo: string | null; temp?: string | null };

const iniciais = (nome: string | null) => (nome ?? "?").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
export const formatarPrazo = (d: string | null) => {
  if (!d) return "Sem data";
  const [a, m, di] = d.split("-");
  const hoje = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);
  return d === hoje ? "Hoje" : `${di}/${m}/${a.slice(2)}`;
};

export function Kanban({ etapas, negocios: inicial }: { etapas: Etapa[]; negocios: NegocioCartao[] }) {
  const [negocios, setNegocios] = useState(inicial);
  const [sobre, setSobre] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  const hoje = new Date(Date.now() - 4 * 3600e3).toISOString().slice(0, 10);

  const refs = useRef(new Map<string, HTMLElement>());
  const posicoes = useRef<Map<string, DOMRect> | null>(null);
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [ganho, setGanho] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  // FLIP: os cartões deslizam da posição antiga para a nova
  useLayoutEffect(() => {
    const antes = posicoes.current;
    if (!antes) return;
    posicoes.current = null;
    refs.current.forEach((el, id) => {
      const b = antes.get(id);
      if (!b) return;
      const r = el.getBoundingClientRect();
      const dx = b.left - r.left, dy = b.top - r.top;
      if (!dx && !dy) return;
      el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 440, easing: "cubic-bezier(.2,.8,.2,1)" });
    });
  }, [negocios]);

  function soltar(etapaId: string, id: string) {
    setSobre(null);
    setArrastando(null);
    const antes = negocios;
    if (!id || antes.find((n) => n.id === id)?.etapa_id === etapaId) return;
    const m = new Map<string, DOMRect>();
    refs.current.forEach((el, k) => m.set(k, el.getBoundingClientRect()));
    posicoes.current = m;
    const destino = etapas.find((e) => e.id === etapaId);
    if (destino?.tipo === "ganho") {
      const n = antes.find((x) => x.id === id);
      setGanho(id); setAviso(`Negócio ganho! ${n ? moeda(n.valor) : ""}`);
      setTimeout(() => setGanho(null), 1400); setTimeout(() => setAviso(null), 3300);
    }
    setNegocios(antes.map((n) => (n.id === id ? { ...n, etapa_id: etapaId } : n)));
    iniciar(async () => {
      const r = await moverNegocio(id, etapaId);
      if (!r.ok) setNegocios(antes); // volta se o banco recusar
    });
  }

  return (
    <div className="grid gap-4 max-sm:grid-cols-1 sm:grid-cols-2 xl:grid-cols-[repeat(var(--n),minmax(0,1fr))]" style={{ ["--n" as string]: Math.min(etapas.length, 6) }}>
      {etapas.map((e) => {
        const itens = negocios.filter((n) => n.etapa_id === e.id);
        const total = itens.reduce((s, n) => s + Number(n.valor), 0);
        return (
          <section key={e.id}
            onDragOver={(ev) => { ev.preventDefault(); setSobre(e.id); }}
            onDragLeave={() => setSobre(null)}
            onDrop={(ev) => soltar(e.id, ev.dataTransfer.getData("text/plain"))}
            style={{ borderTopColor: e.cor, outlineColor: e.cor }}
            className={`min-h-[310px] min-w-0 rounded-[13px] border-t-[3px] bg-areia px-2.5 pb-3 ${sobre === e.id ? "outline-2 outline-dashed" : ""}`}>
            <div className="px-1 pb-4 pt-3.5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-semibold"><i className="h-2 w-2 rounded-full" style={{ background: e.cor }} />{e.nome}
                  <span className="rounded-md bg-[#e9dbcf] px-1.5 py-px text-xs font-semibold text-[#566278]">{itens.length}</span></h2>
                <Link href={`/funil/novo?etapa=${e.id}`} aria-label={`Adicionar em ${e.nome}`} className="grid h-6 w-6 place-items-center rounded-md text-suave hover:bg-white"><Icone nome="mais" className="h-4 w-4" /></Link>
              </div>
              <p className="ml-4 mt-1 text-[13px] text-suave tabular-nums">{moeda(total)}</p>
            </div>
            {itens.map((n) => (
              <article key={n.id} draggable ref={(el) => { if (el) refs.current.set(n.id, el); else refs.current.delete(n.id); }}
                onDragStart={(ev) => { ev.dataTransfer.setData("text/plain", n.id); setArrastando(n.id); }} onDragEnd={() => setArrastando(null)}
                className={`${ganho === n.id ? "cartao-ganho " : ""}${arrastando === n.id ? "scale-[.97] border-dashed opacity-35 " : ""}mb-2.5 cursor-grab rounded-[13px] border border-linha bg-card p-[14px_15px_15px] shadow-[0_2px_4px_rgba(25,47,73,0.03)] hover:-translate-y-0.5 hover:shadow-[0_5px_14px_rgba(23,46,68,0.08)] active:cursor-grabbing`}>
                <Link href={`/funil/${n.id}`} draggable={false} className="block">
                  <span className="flex flex-wrap items-center gap-1.5">{n.tag && <span className="rounded-md bg-lavanda px-2 py-1 text-[11px] font-semibold text-champanhe">{n.tag}</span>}<Temperatura valor={n.temp} /></span>
                  <b className="mb-2 mt-3 block text-[15px] font-semibold leading-snug">{n.titulo}</b>
                  <span className="flex items-center gap-2 text-[13px] text-suave">
                    <span className="grid h-[25px] w-[25px] shrink-0 place-items-center rounded-full bg-lavanda text-[10px] font-semibold text-champanhe">{iniciais(n.contato)}</span>
                    <span className="truncate">{n.contato}</span>
                  </span>
                  <span className="mt-4 flex flex-wrap items-center justify-between gap-1 border-t border-linha pt-3 text-sm">
                    <span className="font-semibold tabular-nums">{moeda(n.valor)}</span>
                    <span className={`flex items-center gap-1 text-xs ${n.prazo && n.prazo < hoje ? "text-[#c34545]" : "text-suave"}`}><Icone nome="calendario" className="h-3.5 w-3.5" />{formatarPrazo(n.prazo)}</span>
                  </span>
                </Link>
              </article>
            ))}
            <Link href={`/funil/novo?etapa=${e.id}`} className="flex h-10 items-center justify-center gap-2 rounded-[9px] border border-dashed border-[#c6b3a6] text-[13px] font-medium text-suave hover:bg-white">
              <Icone nome="mais" className="h-4 w-4" />Adicionar negócio
            </Link>
          </section>
        );
      })}
      <div role="status" aria-live="polite" className={`aviso fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-[14px] border border-white/10 bg-[rgba(33,26,27,.9)] px-4 py-3 font-medium text-[#fbf5e9] shadow-2xl backdrop-blur-xl pointer-events-none ${aviso ? "-translate-x-1/2 opacity-100" : "-translate-x-1/2 translate-y-4 scale-95 opacity-0"}`}>
        <Icone nome="trofeu" className="h-[18px] w-[18px] text-[#76d6a3]" />{aviso}
      </div>
    </div>
  );
}

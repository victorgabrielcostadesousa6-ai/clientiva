"use client";
// Quadro Kanban: arraste um cartão para outra coluna para mudar a etapa.
import { useState, useTransition } from "react";
import { moverNegocio } from "@/app/(app)/funil/actions";

type Etapa = { id: string; nome: string; tipo: string };
type Negocio = { id: string; titulo: string; valor: number; etapa_id: string; contato: string | null };

const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function Kanban({ etapas, negocios: inicial }: { etapas: Etapa[]; negocios: Negocio[] }) {
  const [negocios, setNegocios] = useState(inicial);
  const [sobre, setSobre] = useState<string | null>(null);
  const [, iniciar] = useTransition();

  function soltar(etapaId: string, id: string) {
    setSobre(null);
    const antes = negocios;
    if (antes.find((n) => n.id === id)?.etapa_id === etapaId) return;
    setNegocios(antes.map((n) => (n.id === id ? { ...n, etapa_id: etapaId } : n)));
    iniciar(async () => {
      const r = await moverNegocio(id, etapaId);
      if (!r.ok) setNegocios(antes); // volta se o banco recusar
    });
  }

  const iniciais = (nome: string | null) => (nome ?? "?").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {etapas.map((e) => {
        const itens = negocios.filter((n) => n.etapa_id === e.id);
        const total = itens.reduce((s, n) => s + Number(n.valor), 0);
        const ponto = e.tipo === "ganho" ? "bg-salvia" : e.tipo === "perdido" ? "bg-grafite/35" : "bg-champanhe";
        return (
          <section key={e.id}
            onDragOver={(ev) => { ev.preventDefault(); setSobre(e.id); }}
            onDragLeave={() => setSobre(null)}
            onDrop={(ev) => soltar(e.id, ev.dataTransfer.getData("text/plain"))}
            className={`w-72 shrink-0 rounded-xl bg-areia/70 p-3 transition-shadow ${sobre === e.id ? "ring-2 ring-champanhe" : ""}`}>
            <div className="mb-3 flex items-center justify-between px-1">
              <h2 className="flex items-center gap-2 text-sm font-semibold"><span className={`h-2 w-2 rounded-full ${ponto}`} />{e.nome}</h2>
              <span className="rounded-full bg-white px-2 py-0.5 text-xs text-grafite/70">{itens.length}</span>
            </div>
            <p className="mb-3 px-1 text-xs text-grafite/60 tabular-nums">{moeda(total)}</p>
            <div className="flex min-h-16 flex-col gap-2">
              {itens.map((n) => (
                <article key={n.id} draggable
                  onDragStart={(ev) => ev.dataTransfer.setData("text/plain", n.id)}
                  className="cursor-grab rounded-lg border border-linha bg-white p-3 shadow-[0_1px_2px_rgba(45,44,51,0.06)] hover:border-champanhe active:cursor-grabbing">
                  <p className="text-sm font-medium leading-snug">{n.titulo}</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="flex min-w-0 items-center gap-2 text-xs text-grafite/70">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-areia text-[10px] font-semibold text-bronze">{iniciais(n.contato)}</span>
                      <span className="truncate">{n.contato}</span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">{moeda(Number(n.valor))}</span>
                  </div>
                </article>
              ))}
              {!itens.length && <p className="rounded-lg border border-dashed border-linha px-3 py-4 text-center text-xs text-grafite/50">Arraste um negócio para cá</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

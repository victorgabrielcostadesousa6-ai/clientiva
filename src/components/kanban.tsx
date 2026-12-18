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

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {etapas.map((e) => {
        const itens = negocios.filter((n) => n.etapa_id === e.id);
        const total = itens.reduce((s, n) => s + Number(n.valor), 0);
        const cor = e.tipo === "ganho" ? "border-salvia" : e.tipo === "perdido" ? "border-grafite/30" : "border-champanhe/50";
        return (
          <section key={e.id}
            onDragOver={(ev) => { ev.preventDefault(); setSobre(e.id); }}
            onDragLeave={() => setSobre(null)}
            onDrop={(ev) => soltar(e.id, ev.dataTransfer.getData("text/plain"))}
            className={`w-64 shrink-0 rounded-xl border-t-4 bg-areia p-3 ${cor} ${sobre === e.id ? "ring-2 ring-champanhe" : ""}`}>
            <h2 className="font-serif text-lg font-semibold">{e.nome}</h2>
            <p className="mb-3 text-xs text-bronze">{itens.length} · {moeda(total)}</p>
            <div className="flex min-h-16 flex-col gap-2">
              {itens.map((n) => (
                <article key={n.id} draggable
                  onDragStart={(ev) => ev.dataTransfer.setData("text/plain", n.id)}
                  className="cursor-grab rounded-lg bg-marfim p-3 shadow-sm active:cursor-grabbing">
                  <p className="text-sm font-medium">{n.titulo}</p>
                  <p className="text-xs text-grafite/70">{n.contato}</p>
                  <p className="mt-1 text-sm text-bronze">{moeda(Number(n.valor))}</p>
                </article>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

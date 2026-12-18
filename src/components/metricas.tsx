import { Icone } from "@/components/icones";
import { ValorAnimado } from "@/components/valor-animado";

export const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: v % 1 ? 2 : 0 });

// Minigráfico com dados reais: soma por dia nos últimos 14 dias
export function serieDiaria(itens: { data: string | null; valor: number }[], dias = 14) {
  const base = Date.now();
  const v = Array(dias).fill(0);
  for (const i of itens) {
    if (!i.data) continue;
    const d = Math.floor((base - new Date(i.data).getTime()) / 86400000);
    if (d >= 0 && d < dias) v[dias - 1 - d] += i.valor;
  }
  return v;
}

function Minigrafico({ valores, cor }: { valores: number[]; cor: string }) {
  const max = Math.max(1, ...valores);
  const pts = valores.map((v, i) => `${(i / (valores.length - 1)) * 100},${36 - (v / max) * 32}`).join(" ");
  return (
    <svg className="absolute bottom-4 right-3.5 h-9 w-[31%]" viewBox="0 0 100 40" preserveAspectRatio="none" style={{ stroke: cor, strokeWidth: 2, fill: "none" }}>
      <title>Últimos 14 dias</title>
      <polyline points={pts} />
    </svg>
  );
}

export type Metrica = { icone: string; titulo: string; valor: string; cor: string; fundo: string; serie?: number[]; nota?: string; numero?: number; formato?: "moeda" | "inteiro" | "percent" };

export function CartoesMetricas({ itens }: { itens: Metrica[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 max-sm:gap-2.5 lg:grid-cols-4">
      {itens.map((m) => (
        <div key={m.titulo} className="relative overflow-hidden rounded-[13px] border border-linha bg-card p-[17px_18px] shadow-[0_2px_4px_rgba(25,47,73,0.03)]">
          <div className="flex items-center gap-2.5 text-[13px] font-medium text-[#526078]">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[9px]" style={{ background: `color-mix(in srgb, ${m.cor} 15%, var(--card))`, color: m.cor }}><Icone nome={m.icone} className="h-[18px] w-[18px]" /></span>
            {m.titulo}
          </div>
          {m.serie && <Minigrafico valores={m.serie} cor={m.cor} />}
          <strong className="relative mt-2.5 block w-fit max-w-full bg-card pr-1 text-[clamp(22px,1.8vw,32px)] font-semibold tracking-tight tabular-nums">{m.numero !== undefined && m.formato ? <ValorAnimado numero={m.numero} formato={m.formato} /> : m.valor}</strong>
          {m.nota && <p className="mt-1 text-xs text-suave">{m.nota}</p>}
        </div>
      ))}
    </div>
  );
}

type N = { valor: number | string; status: string; criado_em: string; fechado_em: string | null };
// Cartões gerais do funil (todos os negócios visíveis ao usuário)
export function metricasDoFunil(negocios: N[]): Metrica[] {
  const abertos = negocios.filter((n) => n.status === "aberto");
  const ganhos = negocios.filter((n) => n.status === "ganho");
  const fechados = ganhos.length + negocios.filter((n) => n.status === "perdido").length;
  const conv = fechados ? ((ganhos.length * 100) / fechados).toFixed(1).replace(".", ",") + "%" : "—";
  const soma = (a: N[]) => a.reduce((s, n) => s + Number(n.valor), 0);
  return [
    { icone: "pasta", titulo: "Negócios abertos", valor: String(abertos.length), numero: abertos.length, formato: "inteiro", cor: "var(--bronze)", fundo: "#f5e5e9", serie: serieDiaria(abertos.map((n) => ({ data: n.criado_em, valor: 1 }))), nota: "criados por dia, 14 dias" },
    { icone: "financeiro", titulo: "Valor em aberto", valor: moeda(soma(abertos)), numero: soma(abertos), formato: "moeda", cor: "var(--bronze)", fundo: "#f3e0e5", serie: serieDiaria(abertos.map((n) => ({ data: n.criado_em, valor: Number(n.valor) }))) },
    { icone: "trofeu", titulo: "Valor ganho", valor: moeda(soma(ganhos)), numero: soma(ganhos), formato: "moeda", cor: "var(--grafite)", fundo: "", serie: serieDiaria(ganhos.map((n) => ({ data: n.fechado_em, valor: Number(n.valor) }))) },
    { icone: "alvo", titulo: "Taxa de conversão", valor: conv, numero: fechados ? (ganhos.length * 100) / fechados : undefined, formato: "percent", cor: "#c28a5a", fundo: "#f5e9d7", nota: fechados ? `${ganhos.length} ganhos de ${fechados} fechados` : "Sem negócios fechados" },
  ];
}

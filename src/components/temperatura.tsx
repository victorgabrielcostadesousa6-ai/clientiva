// Selo do radar de leads: quente, morno ou frio
const ESTILO: Record<string, string> = {
  quente: "bg-[#fde3d6] text-[#b4421a]",
  morno: "bg-[#fbefc9] text-[#8a6410]",
  frio: "bg-[#dfe9f3] text-[#3a5f86]",
};
const ROTULO: Record<string, string> = { quente: "Quente", morno: "Morno", frio: "Frio" };

export function Temperatura({ valor }: { valor?: string | null }) {
  if (!valor) return null;
  return <span title="Radar de leads: pontos por interação e recência" className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${ESTILO[valor]}`}>{valor === "quente" ? "🔥" : valor === "morno" ? "◐" : "❄"} {ROTULO[valor]}</span>;
}

export type Radar = { contato_id: string; ultimo_contato_em: string | null; pontos: number; temperatura: string };

// "há 3 dias", "hoje"
export function haQuanto(iso: string | null | undefined) {
  if (!iso) return "sem contato";
  const dias = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  return dias <= 0 ? "hoje" : dias === 1 ? "ontem" : `há ${dias} dias`;
}

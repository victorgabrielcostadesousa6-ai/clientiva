// Gráficos de rosca em SVG puro (sem biblioteca), com as cores do sistema.
const R = 40, C = 2 * Math.PI * R;
const moeda = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const CORES = ["var(--champanhe)", "#c97892", "var(--bronze)", "var(--salvia)", "#a36b44", "#ddb4bf", "#69575a", "#e0b25b"];

type Fatia = { nome: string; valor: number; cor: string };

function Desenho({ fatias, centro, sub, tam }: { fatias: Fatia[]; centro: string; sub?: string; tam: string }) {
  const total = fatias.reduce((s, f) => s + f.valor, 0);
  let acc = 0;
  return (
    <svg viewBox="0 0 100 100" className={tam} role="img" aria-label={`${centro} ${sub ?? ""}`}>
      <circle cx="50" cy="50" r={R} fill="none" stroke="var(--areia)" strokeWidth="14" />
      {total > 0 && fatias.filter((f) => f.valor > 0).map((f, i) => {
        const len = (f.valor / total) * C;
        const el = <circle key={i} cx="50" cy="50" r={R} fill="none" stroke={f.cor} strokeWidth="14" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 50 50)" />;
        acc += len;
        return el;
      })}
      <text x="50" y={sub ? 51 : 56} textAnchor="middle" fontSize="17" fontWeight="700" fill="var(--grafite)">{centro}</text>
      {sub && <text x="50" y="63" textAnchor="middle" fontSize="7" fill="var(--suave)">{sub}</text>}
    </svg>
  );
}

// Meta: percentual atingido no centro, vendido contra o que falta
export function RoscaMeta({ vendido, meta, tam = "h-40 w-40" }: { vendido: number; meta: number; tam?: string }) {
  const pct = meta > 0 ? Math.round((vendido / meta) * 100) : 0;
  const falta = Math.max(0, meta - vendido);
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <Desenho tam={tam} fatias={meta > 0 ? [{ nome: "Vendido", valor: Math.min(vendido, meta), cor: "var(--champanhe)" }, { nome: "Falta", valor: falta, cor: "transparent" }] : []} centro={meta > 0 ? `${pct}%` : "—"} sub={meta > 0 ? "da meta" : "sem meta"} />
      <ul className="space-y-1 text-sm">
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-champanhe" />Vendido <b className="tabular-nums">{moeda(vendido)}</b></li>
        <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-full bg-areia ring-1 ring-linha" />{meta > 0 && vendido >= meta ? "Meta batida" : "Falta"} <b className="tabular-nums">{meta > 0 ? moeda(falta) : "—"}</b></li>
      </ul>
    </div>
  );
}

// Participação de cada vendedor no total vendido
export function PizzaParticipacao({ itens }: { itens: { nome: string; valor: number }[] }) {
  const fatias = itens.map((f, i) => ({ ...f, cor: CORES[i % CORES.length] }));
  const total = fatias.reduce((s, f) => s + f.valor, 0);
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <Desenho tam="h-40 w-40" fatias={fatias} centro={total > 0 ? moeda(total).replace(/\s/g, " ") : "—"} sub={total > 0 ? "vendido" : "sem vendas"} />
      <ul className="space-y-1 text-sm">
        {fatias.map((f) => (
          <li key={f.nome} className="flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full" style={{ background: f.cor }} />{f.nome} <b className="tabular-nums">{total > 0 ? Math.round((f.valor / total) * 100) : 0}%</b> <span className="text-suave">{moeda(f.valor)}</span></li>
        ))}
      </ul>
    </div>
  );
}

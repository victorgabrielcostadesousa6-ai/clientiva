// Lê um valor em reais digitado por uma pessoa: "1.500,50", "1500,50", "1500.50", "R$ 1.500" → número.
export function lerValor(v: unknown): number {
  let s = String(v ?? "").replace(/R\$|\s/g, "");
  if (!s) return 0;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

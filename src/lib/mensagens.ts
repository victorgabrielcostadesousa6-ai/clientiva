// Preenche as variáveis de uma mensagem pronta.
export function preencher(texto: string, v: { nome?: string | null; empresa?: string | null; vendedor?: string | null }) {
  const primeiro = (v.nome ?? "").trim().split(/\s+/)[0] || "";
  return texto
    .replaceAll("{nome}", primeiro || "tudo bem")
    .replaceAll("{empresa}", v.empresa ?? "")
    .replaceAll("{vendedor}", v.vendedor ?? "");
}
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

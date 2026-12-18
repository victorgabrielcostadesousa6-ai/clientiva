// Gera CSV que o Excel brasileiro abre direto (separador ; e BOM UTF-8).
// Valores que começam com = + - @ ganham um apóstrofo para não virarem fórmula.
export function paraCsv(cabecalho: string[], linhas: (string | number | null | undefined)[][]) {
  const cel = (v: string | number | null | undefined) => {
    let t = v == null ? "" : String(v);
    if (/^[=+\-@\t\r]/.test(t) && typeof v !== "number") t = "'" + t;
    return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  };
  return "\uFEFF" + [cabecalho, ...linhas].map((l) => l.map(cel).join(";")).join("\r\n");
}
export function respostaCsv(nome: string, corpo: string) {
  return new Response(corpo, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${nome}"` } });
}

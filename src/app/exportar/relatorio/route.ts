import { registrarEvento } from "@/lib/lgpd";
import { redirect } from "next/navigation";
import { empresaAtual } from "@/lib/empresa";
import { TIPOS, carregar, montar, csv, type TipoRel } from "@/lib/relatorios";

export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const { supabase, empresaId, papel } = await empresaAtual();
  if (!empresaId || (papel !== "dono" && papel !== "gestor")) redirect("/");
  const tipo = (TIPOS.find((t) => t.id === u.get("tipo"))?.id ?? "resumo") as TipoRel;
  const d = await carregar(supabase, u.get("de") ?? undefined, u.get("ate") ?? undefined, u.get("v") || undefined);
  await registrarEvento(supabase, empresaId, "exportar", "relatorio", tipo);
  return new Response(csv(montar(tipo, d)), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="relatorio-${tipo}-${d.p.de}-a-${d.p.ate}.csv"` } });
}

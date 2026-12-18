import { criarClienteServidor } from "@/lib/supabase/server";

export default async function Hoje() {
  const supabase = await criarClienteServidor();
  const { data: empresas } = await supabase.from("empresas").select("nome");
  return (
    <>
      <h1 className="text-4xl font-semibold">Hoje</h1>
      <p className="mt-2 text-bronze">Bem-vindo à {empresas?.map((e) => e.nome).join(", ") || "sua empresa"}.</p>
      <p className="mt-6 text-sm text-grafite/70">As tarefas do dia aparecerão aqui (Fase 4).</p>
    </>
  );
}

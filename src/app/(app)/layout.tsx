import { criarClienteServidor } from "@/lib/supabase/server";
import { MenuLateral } from "@/components/menu-lateral";
import { sair } from "../login/actions";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const supabase = await criarClienteServidor();
  // O RLS garante que só voltam as empresas do usuário logado.
  const { data: empresas } = await supabase.from("empresas").select("id, nome").order("nome");
  const nome = empresas?.[0]?.nome ?? "Sem empresa";
  return (
    <div className="flex min-h-screen max-md:flex-col">
      <MenuLateral empresa={nome} sair={sair} />
      <main className="flex-1 p-6 md:p-10">{children}</main>
    </div>
  );
}

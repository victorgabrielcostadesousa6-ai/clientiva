import { empresaAtual } from "@/lib/empresa";
import { MenuLateral } from "@/components/menu-lateral";
import { sair } from "../login/actions";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const { empresaNome, ehAdmin, financeiro } = await empresaAtual();
  return (
    <div className="flex min-h-screen max-md:flex-col">
      <MenuLateral empresa={empresaNome} sair={sair} ehAdmin={ehAdmin} financeiro={financeiro} />
      <main className="flex-1 p-6 md:p-10">{children}</main>
    </div>
  );
}

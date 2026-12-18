import { notFound } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";
import { ChatCaixa } from "./chat-caixa";

export const metadata = { title: "Chat", robots: { index: false } };

export default async function Chat({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await criarClienteServidor();
  const { data: nome } = await supabase.rpc("nome_empresa_formulario", { p_token: token });
  if (!nome) notFound();
  return <ChatCaixa token={token} nome={nome as string} />;
}

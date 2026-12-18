"use server";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

// Recebe o formulário público. O banco valida o link e o tamanho dos campos.
export async function enviarLead(token: string, f: FormData) {
  // Campo escondido: robôs preenchem, pessoas não.
  if (String(f.get("site") ?? "")) redirect(`/f/${token}?ok=1`);
  const supabase = await criarClienteServidor();
  const { data } = await supabase.rpc("capturar_lead", {
    p_token: token,
    p_nome: String(f.get("nome") ?? ""),
    p_telefone: String(f.get("telefone") ?? ""),
    p_email: String(f.get("email") ?? ""),
    p_mensagem: String(f.get("mensagem") ?? ""),
    p_campanha: String(f.get("campanha") ?? "").slice(0, 120) || null,
    p_fonte: String(f.get("fonte") ?? "").slice(0, 60) || null,
  });
  redirect(`/f/${token}?${data ? "ok=1" : "erro=1"}`);
}

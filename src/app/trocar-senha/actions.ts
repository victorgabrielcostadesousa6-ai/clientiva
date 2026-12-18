"use server";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function trocarSenha(_: { erro?: string } | undefined, f: FormData) {
  const nova = String(f.get("senha") ?? "");
  if (nova.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (nova !== String(f.get("confirma") ?? "")) return { erro: "As senhas não são iguais." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.updateUser({ password: nova });
  if (error) return { erro: "Não foi possível trocar: " + error.message };
  await supabase.rpc("marcar_senha_trocada");
  // O login em uso ainda carrega o aviso de senha provisória: renova para valer o estado novo
  await supabase.auth.refreshSession();
  redirect("/");
}

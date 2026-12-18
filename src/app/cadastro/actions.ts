"use server";
import { headers } from "next/headers";
import { criarClienteServidor } from "@/lib/supabase/server";

// Cadastro de quem recebeu convite: entra na empresa pelo e-mail convidado.
export async function cadastrar(_: { erro?: string; ok?: boolean } | undefined, f: FormData) {
  const email = String(f.get("email") ?? "").trim().toLowerCase();
  const senha = String(f.get("senha") ?? "");
  const nome = String(f.get("nome") ?? "").trim();
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  const h = await headers();
  const origem = process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signUp({
    email, password: senha,
    options: { data: { nome }, emailRedirectTo: `${origem}/auth/confirm` },
  });
  if (error) return { erro: "Não foi possível cadastrar: " + error.message };
  return { ok: true };
}

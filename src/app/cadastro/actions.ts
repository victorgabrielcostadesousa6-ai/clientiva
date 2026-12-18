"use server";
import { redirect } from "next/navigation";
import { criarClienteServidor } from "@/lib/supabase/server";

// Cadastro só com convite: o banco valida o token (único, com validade, uso único) e usa o e-mail do convite.
export async function cadastrar(token: string, _: { erro?: string } | undefined, f: FormData) {
  const nome = String(f.get("nome") ?? "").trim();
  const senha = String(f.get("senha") ?? "");
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres." };
  const supabase = await criarClienteServidor();
  const { data: email, error } = await supabase.rpc("criar_usuario_convite", { p_token: token, p_nome: nome, p_senha: senha });
  if (error || typeof email !== "string") return { erro: error?.message ?? "Não foi possível criar o acesso." };
  const { error: e2 } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (e2) redirect("/login");
  redirect("/");
}

"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { criarClienteServidor } from "@/lib/supabase/server";

const ERRO = "Empresa, e-mail ou senha incorretos.";

export async function entrar(_: { erro?: string } | undefined, formData: FormData) {
  const supabase = await criarClienteServidor();
  const codigo = String(formData.get("empresa") ?? "").trim();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("senha") ?? ""),
  });
  if (error) return { erro: ERRO };
  // O usuário precisa pertencer à empresa do código (administrador da plataforma entra sem código)
  const { data: ok } = await supabase.rpc("login_valido", { p_codigo: codigo });
  if (ok !== true) {
    await supabase.auth.signOut();
    return { erro: ERRO };
  }
  const tema = data.user?.user_metadata?.tema;
  if (tema === "escuro" || tema === "claro") (await cookies()).set("tema", tema, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/");
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}

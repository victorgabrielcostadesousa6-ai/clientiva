"use server";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { criarClienteServidor } from "@/lib/supabase/server";

export async function entrar(_: { erro?: string } | undefined, formData: FormData) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("senha") ?? ""),
  });
  if (error) return { erro: "E-mail ou senha incorretos." };
  // Traz o tema salvo na conta para este navegador
  const tema = data.user?.user_metadata?.tema;
  if (tema === "escuro" || tema === "claro") (await cookies()).set("tema", tema, { path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/");
}

export async function sair() {
  const supabase = await criarClienteServidor();
  await supabase.auth.signOut();
  redirect("/login");
}

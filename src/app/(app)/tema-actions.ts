"use server";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { criarClienteServidor } from "@/lib/supabase/server";

// Guarda o tema no navegador (cookie) e na conta do usuário (para valer em outros aparelhos)
export async function definirTema(tema: "claro" | "escuro") {
  (await cookies()).set("tema", tema, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  const supabase = await criarClienteServidor();
  await supabase.auth.updateUser({ data: { tema } });
  revalidatePath("/", "layout");
}

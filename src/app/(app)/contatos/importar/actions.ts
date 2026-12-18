"use server";
import { revalidatePath } from "next/cache";
import { empresaAtual } from "@/lib/empresa";
import { chaveTelefone } from "@/lib/csv";

export type LinhaImport = { nome: string; telefone: string; email: string; origem: string; tags: string; documento: string; razao: string };

// Diz quais telefones/e-mails da planilha já existem na empresa.
export async function verificarDuplicados(telefones: string[], emails: string[]) {
  const { supabase } = await empresaAtual();
  const tel = new Set<string>(), mail = new Set<string>();
  // Busca em lotes para não estourar o limite da consulta.
  const { data } = await supabase.from("contatos").select("telefone, email").limit(20000);
  for (const c of data ?? []) {
    if (c.telefone) tel.add(chaveTelefone(c.telefone));
    if (c.email) mail.add(c.email.toLowerCase());
  }
  return {
    telefones: telefones.filter((t) => t && tel.has(chaveTelefone(t))),
    emails: emails.filter((e) => e && mail.has(e.toLowerCase())),
  };
}

export async function importarContatos(linhas: LinhaImport[]) {
  const { supabase, empresaId, usuarioId } = await empresaAtual();
  if (!empresaId) return { importados: 0, erro: "Usuário sem empresa." };
  const { data: origens } = await supabase.from("origens").select("id, nome");
  const porNome = new Map((origens ?? []).map((o) => [o.nome.toLowerCase(), o.id]));

  const registros = linhas.slice(0, 2000).filter((l) => l.nome.trim()).map((l) => ({
    empresa_id: empresaId,
    responsavel_id: usuarioId,
    nome: l.nome.trim(),
    telefone: l.telefone.trim() || null,
    email: l.email.trim().toLowerCase() || null,
    origem_id: porNome.get(l.origem.trim().toLowerCase()) ?? null,
    ...(() => {
      const doc = l.documento.replace(/\D/g, "").slice(0, 20);
      const razao = l.razao.trim().slice(0, 120);
      return { documento: doc || null, razao_social: razao || null, tipo_pessoa: doc.length === 14 || razao ? "pj" : "pf" };
    })(),
    tags: l.tags.split(/[,;|]/).map((t) => t.trim()).filter(Boolean),
  }));

  let importados = 0;
  for (let i = 0; i < registros.length; i += 200) {
    const { error } = await supabase.from("contatos").insert(registros.slice(i, i + 200));
    if (error) return { importados, erro: "Falhou no lote " + (i / 200 + 1) + ": " + error.message };
    importados += Math.min(200, registros.length - i);
  }
  revalidatePath("/contatos");
  return { importados };
}

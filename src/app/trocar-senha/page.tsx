"use client";
import { useActionState } from "react";
import { trocarSenha } from "./actions";
import { CampoSenha } from "@/components/campo-senha";

const campo = "mb-4 w-full rounded-lg border border-linha bg-marfim px-3 py-2 outline-none focus:border-champanhe";

export default function TrocarSenha() {
  const [estado, acao, pendente] = useActionState(trocarSenha, undefined);
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form action={acao} className="w-full max-w-sm rounded-2xl border border-champanhe/40 bg-white p-8 shadow-sm">
        <h1 className="text-3xl font-semibold">Clientiva</h1>
        <p className="mb-6 mt-1 text-sm text-bronze">Por segurança, troque a senha provisória por uma só sua.</p>
        <label className="mb-1 block text-sm">Nova senha (mín. 8 caracteres)</label>
        <CampoSenha name="senha" required minLength={8} className={campo} />
        <label className="mb-1 block text-sm">Repita a nova senha</label>
        <CampoSenha name="confirma" required minLength={8} className={campo} />
        {estado?.erro && <p className="mb-3 text-sm text-red-800/80">{estado.erro}</p>}
        <button disabled={pendente} className="w-full rounded-lg bg-champanhe py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60">{pendente ? "Salvando..." : "Trocar senha e entrar"}</button>
      </form>
    </main>
  );
}

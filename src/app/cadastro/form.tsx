"use client";
import { useActionState } from "react";
import { cadastrar } from "./actions";
import { CampoSenha } from "@/components/campo-senha";

const campo = "mb-4 w-full rounded-lg border border-linha bg-marfim px-3 py-2 outline-none focus:border-champanhe";

export function FormCadastro({ token, email }: { token: string; email: string }) {
  const [estado, acao, pendente] = useActionState(cadastrar.bind(null, token), undefined);
  return (
    <form action={acao}>
      <label className="mb-1 block text-sm">Nome</label>
      <input name="nome" required maxLength={80} className={campo} />
      <label className="mb-1 block text-sm">E-mail do convite</label>
      <input value={email} readOnly className={`${campo} opacity-70`} />
      <label className="mb-1 block text-sm">Senha (mín. 8 caracteres)</label>
      <CampoSenha name="senha" required minLength={8} className={campo} />
      {estado?.erro && <p className="mb-3 text-sm text-red-800/80">{estado.erro}</p>}
      <button disabled={pendente} className="w-full rounded-lg bg-champanhe py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60">{pendente ? "Criando..." : "Criar acesso"}</button>
    </form>
  );
}

"use client";
import Link from "next/link";
import { useActionState } from "react";
import { cadastrar } from "./actions";

const campo = "mb-4 w-full rounded-lg border border-linha bg-marfim px-3 py-2 outline-none focus:border-champanhe";

export default function Cadastro() {
  const [estado, acao, pendente] = useActionState(cadastrar, undefined);
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form action={acao} className="w-full max-w-sm rounded-2xl border border-champanhe/40 bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)] p-8 shadow-sm">
        <h1 className="text-3xl font-semibold">Clientiva</h1>
        <p className="mb-6 mt-1 text-sm text-bronze">Crie seu acesso com o e-mail em que recebeu o convite.</p>
        {estado?.ok ? (
          <p className="text-sm">Quase lá! Enviamos um e-mail de confirmação. Abra o link para ativar a conta e depois <Link href="/login" className="text-bronze underline">entre aqui</Link>.</p>
        ) : (
          <>
            <label className="mb-1 block text-sm">Nome</label>
            <input name="nome" required className={campo} />
            <label className="mb-1 block text-sm">E-mail do convite</label>
            <input name="email" type="email" required className={campo} />
            <label className="mb-1 block text-sm">Senha (mín. 8 caracteres)</label>
            <input name="senha" type="password" required minLength={8} className={campo} />
            {estado?.erro && <p className="mb-3 text-sm text-red-800/80">{estado.erro}</p>}
            <button disabled={pendente} className="w-full rounded-lg bg-champanhe py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60">
              {pendente ? "Criando..." : "Criar acesso"}
            </button>
            <p className="mt-4 text-center text-sm"><Link href="/login" className="text-bronze underline">Já tenho conta</Link></p>
            <p className="mt-3 text-center text-xs text-grafite/60">Ao criar o acesso, você aceita os <Link href="/termos" className="underline">Termos</Link> e a <Link href="/privacidade" className="underline">Política de privacidade</Link>.</p>
          </>
        )}
      </form>
    </main>
  );
}

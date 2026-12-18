"use client";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { entrar } from "./actions";
import { CampoSenha } from "@/components/campo-senha";

export default function Login() {
  const [estado, acao, pendente] = useActionState(entrar, undefined);
  // Lembra o código da empresa neste aparelho
  const [codigo, setCodigo] = useState("");
  const [email, setEmail] = useState("");
  const [expirou, setExpirou] = useState(false);
  useEffect(() => { setCodigo(localStorage.getItem("clientiva-empresa") ?? ""); setExpirou(new URLSearchParams(location.search).has("expirou")); }, []);
  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      <form action={(f) => { localStorage.setItem("clientiva-empresa", String(f.get("empresa") ?? "").trim().toUpperCase()); acao(f); }} className="w-full max-w-sm rounded-2xl border border-champanhe/40 bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)] p-8 shadow-sm">
        <h1 className="text-3xl font-semibold">Clientiva</h1>
        <p className="mb-6 mt-1 text-sm text-bronze">Entre para acessar o seu CRM.</p>
        <label className="mb-1 block text-sm">Empresa (código)</label>
        <input name="empresa" value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} maxLength={12} autoCapitalize="characters" autoComplete="off" placeholder="Ex.: AB12CD" className="mb-4 w-full rounded-lg border border-linha bg-marfim px-3 py-2 uppercase tracking-wider outline-none focus:border-champanhe" />
        <label className="mb-1 block text-sm">E-mail</label>
        <input name="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mb-4 w-full rounded-lg border border-linha bg-marfim px-3 py-2 outline-none focus:border-champanhe" />
        <label className="mb-1 block text-sm">Senha</label>
        <CampoSenha name="senha" required className="mb-4 w-full rounded-lg border border-linha bg-marfim px-3 py-2 outline-none focus:border-champanhe" />
        {expirou && !estado?.erro && <p className="mb-3 text-sm text-bronze">Você ficou 30 minutos sem usar o sistema e foi desconectado por segurança. Entre de novo.</p>}
        {estado?.erro && <p className="mb-3 text-sm text-red-800/80">{estado.erro}</p>}
        <button disabled={pendente} className="w-full rounded-lg bg-champanhe py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60">
          {pendente ? "Entrando..." : "Entrar"}
        </button>
        <p className="mt-4 text-center text-sm"><Link href="/cadastro" className="text-bronze underline">Recebi um convite</Link></p>
        <p className="mt-3 text-center text-xs text-grafite/60"><Link href="/termos" className="underline">Termos de uso</Link> · <Link href="/privacidade" className="underline">Privacidade</Link></p>
      </form>
    </main>
  );
}

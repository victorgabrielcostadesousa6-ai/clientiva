"use client";
import { useActionState, useEffect, useState } from "react";
import { confirmarCadastro, iniciarCadastro, verificarLogin } from "./actions";

const campo = "w-full rounded-lg border border-linha bg-marfim px-3 py-2 text-center text-xl tracking-[0.4em] outline-none focus:border-champanhe";
const botao = "w-full rounded-lg bg-champanhe py-2.5 font-medium text-grafite hover:opacity-90 disabled:opacity-60";

export function VerificarLogin() {
  const [estado, acao, pendente] = useActionState(verificarLogin, undefined);
  return (
    <form action={acao}>
      <p className="mb-4 text-sm text-bronze">Abra o aplicativo autenticador no celular e digite o código de 6 números da Clientiva.</p>
      <input name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required autoFocus className={campo} />
      {estado?.erro && <p className="mt-3 text-sm text-red-800/80">{estado.erro}</p>}
      <button disabled={pendente} className={botao + " mt-4"}>{pendente ? "Conferindo..." : "Confirmar"}</button>
    </form>
  );
}

export function CadastrarMfa() {
  const [dados, setDados] = useState<{ id?: string; qr?: string; segredo?: string; erro?: string } | null>(null);
  const [estado, acao, pendente] = useActionState(confirmarCadastro, undefined);
  useEffect(() => { iniciarCadastro().then(setDados); }, []);
  if (!dados) return <p className="text-sm text-bronze">Preparando...</p>;
  if (dados.erro || !dados.id) return <p className="text-sm text-red-800/80">{dados.erro ?? "Erro"}</p>;
  return (
    <form action={acao}>
      <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm text-bronze">
        <li>Instale no celular um aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou Authy).</li>
        <li>Escaneie o QR code abaixo com ele.</li>
        <li>Digite aqui o código de 6 números que o aplicativo mostrar.</li>
      </ol>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={dados.qr} alt="QR code para o aplicativo autenticador" className="mx-auto mb-2 h-44 w-44 rounded bg-white p-2" />
      <p className="mb-4 break-all text-center text-xs text-grafite/60">Sem câmera? Digite esta chave no aplicativo: {dados.segredo}</p>
      <input type="hidden" name="id" value={dados.id} />
      <input name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required className={campo} />
      {estado?.erro && <p className="mt-3 text-sm text-red-800/80">{estado.erro}</p>}
      <button disabled={pendente} className={botao + " mt-4"}>{pendente ? "Conferindo..." : "Ativar verificação"}</button>
    </form>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { iniciarChat, enviarMensagemChat, lerChat } from "./actions";

type Msg = { d: string; t: string; em: string };

export function ChatCaixa({ token, nome }: { token: string; nome: string }) {
  const [chave, setChave] = useState<string | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [erro, setErro] = useState("");
  const [texto, setTexto] = useState("");
  const fim = useRef<HTMLDivElement>(null);
  const armazem = `clientiva-chat-${token}`;

  useEffect(() => { setChave(localStorage.getItem(armazem)); }, [armazem]);
  useEffect(() => {
    if (!chave) return;
    let vivo = true;
    const buscar = async () => { const m = await lerChat(chave); if (vivo) setMsgs(m); };
    buscar();
    const t = setInterval(buscar, 4000);
    return () => { vivo = false; clearInterval(t); };
  }, [chave]);
  useEffect(() => { fim.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);

  async function comecar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErro("");
    const c = await iniciarChat(token, new FormData(e.currentTarget));
    if (!c) return setErro("Não foi possível iniciar. Confira os campos e tente de novo.");
    localStorage.setItem(armazem, c); setChave(c);
  }
  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const t = texto.trim(); if (!t || !chave) return;
    setTexto(""); setMsgs((m) => [...m, { d: "entrada", t, em: new Date().toISOString() }]);
    if (!(await enviarMensagemChat(chave, t))) setErro("Mensagem não enviada.");
  }
  const campo = "mb-2 h-10 w-full rounded-lg border border-[#e4d8cc] bg-white px-3 text-sm outline-none focus:border-[#781f3e]";
  return (
    <main className="flex h-screen flex-col bg-white text-[#2b2024]">
      <header className="bg-[#781f3e] px-4 py-3 text-white"><b className="block text-sm">{nome}</b><span className="text-xs opacity-80">Respondemos assim que possível</span></header>
      {!chave ? (
        <form onSubmit={comecar} className="flex-1 overflow-auto p-4">
          <p className="mb-3 text-sm">Deixe seus dados e sua mensagem. Já respondemos por aqui.</p>
          <input name="nome" required maxLength={120} placeholder="Seu nome" className={campo} />
          <input name="contato" maxLength={160} placeholder="WhatsApp ou e-mail (opcional)" className={campo} />
          <textarea name="texto" required maxLength={1000} rows={3} placeholder="Como podemos ajudar?" className="mb-2 w-full rounded-lg border border-[#e4d8cc] bg-white px-3 py-2 text-sm outline-none focus:border-[#781f3e]" />
          <label className="mb-2 flex items-start gap-2 text-xs text-[#5a4a4c]"><input type="checkbox" name="consentimento" required className="mt-0.5" /><span>Concordo que a empresa use meus dados para responder ao meu contato, conforme a <a href="/privacidade" target="_blank" className="underline">Política de Privacidade</a>.</span></label>
          <input name="site" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
          {erro && <p className="mb-2 text-xs text-red-700">{erro}</p>}
          <button className="h-10 w-full rounded-lg bg-[#781f3e] text-sm font-semibold text-white">Iniciar conversa</button>
        </form>
      ) : (
        <>
          <div className="flex-1 space-y-2 overflow-auto p-3">
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.d === "entrada" ? "justify-end" : "justify-start"}`}>
                <p className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.d === "entrada" ? "bg-[#781f3e] text-white" : "bg-[#f1e9e1]"}`}>{m.t}</p>
              </div>
            ))}
            <div ref={fim} />
          </div>
          {erro && <p className="px-3 text-xs text-red-700">{erro}</p>}
          <form onSubmit={enviar} className="flex gap-2 border-t border-[#eee2d5] p-2">
            <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={1000} placeholder="Escreva sua mensagem" className="h-10 flex-1 rounded-lg border border-[#e4d8cc] px-3 text-sm outline-none" />
            <button className="rounded-lg bg-[#781f3e] px-4 text-sm font-semibold text-white">Enviar</button>
          </form>
        </>
      )}
    </main>
  );
}

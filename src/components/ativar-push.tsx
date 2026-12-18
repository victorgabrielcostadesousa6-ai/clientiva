"use client";
import { useEffect, useState } from "react";
import { salvarInscricao, removerInscricao } from "@/app/(app)/notificacoes-actions";

const chave = (b64: string) => { const p = "=".repeat((4 - (b64.length % 4)) % 4); const r = atob((b64 + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(r, (c) => c.charCodeAt(0)); };

// Liga ou desliga os avisos neste computador (pede permissão ao navegador)
export function AtivarPush({ chavePublica }: { chavePublica: string }) {
  const [estado, setEstado] = useState<"carregando" | "sem-suporte" | "bloqueado" | "desligado" | "ligado">("carregando");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !chavePublica) return setEstado("sem-suporte");
      if (Notification.permission === "denied") return setEstado("bloqueado");
      const reg = await navigator.serviceWorker.register("/sw.js");
      const sub = await reg.pushManager.getSubscription();
      setEstado(sub && Notification.permission === "granted" ? "ligado" : "desligado");
    })().catch(() => setEstado("sem-suporte"));
  }, [chavePublica]);

  async function ligar() {
    setMsg("");
    const perm = await Notification.requestPermission();
    if (perm !== "granted") return setEstado(perm === "denied" ? "bloqueado" : "desligado");
    const reg = await navigator.serviceWorker.register("/sw.js");
    const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave(chavePublica) });
    const j = sub.toJSON();
    const r = await salvarInscricao({ endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? "", auth: j.keys?.auth ?? "" });
    if (!r.ok) return setMsg("Não foi possível ativar neste navegador.");
    setEstado("ligado"); setMsg("Pronto! Os avisos chegam neste computador, mesmo com a Clientiva fechada.");
  }
  async function desligar() {
    const reg = await navigator.serviceWorker.getRegistration("/sw.js");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) { await removerInscricao(sub.endpoint); await sub.unsubscribe(); }
    setEstado("desligado"); setMsg("");
  }
  const botao = "rounded-lg bg-champanhe px-4 py-2 text-sm font-medium text-grafite hover:opacity-90";
  return (
    <div className="mb-4 max-w-2xl text-sm">
      {estado === "ligado" && <p className="mb-2">Avisos ligados neste computador. <button onClick={desligar} className="text-bronze underline">Desligar</button></p>}
      {estado === "desligado" && <button onClick={ligar} className={botao}>Ativar avisos neste computador</button>}
      {estado === "bloqueado" && <p className="text-suave">As notificações estão bloqueadas neste navegador. Libere nas configurações do site (cadeado ao lado do endereço) e volte aqui.</p>}
      {estado === "sem-suporte" && <p className="text-suave">Este navegador não aceita avisos fora da página. Os avisos continuam aparecendo no sino.</p>}
      {msg && <p className="mt-2 text-suave">{msg}</p>}
    </div>
  );
}

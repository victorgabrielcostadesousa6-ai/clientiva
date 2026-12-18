import { timingSafeEqual } from "node:crypto";
import * as webpush from "web-push";

// Recebe do banco (pg_net) as notificações a enviar ao navegador. Protegido por segredo.
// Só aceita endereços dos serviços oficiais de push dos navegadores.
const HOSTS_PUSH = [/(^|\.)fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/, /(^|\.)push\.microsoft\.com$/];
const endpointValido = (u: string) => { try { const x = new URL(u); return x.protocol === "https:" && HOSTS_PUSH.some((r) => r.test(x.hostname)); } catch { return false; } };

export async function POST(req: Request) {
  const segredo = process.env.PUSH_SEGREDO ?? "";
  const recebido = req.headers.get("x-push-segredo") ?? "";
  const a = Buffer.from(segredo), b = Buffer.from(recebido);
  if (!segredo || a.length !== b.length || !timingSafeEqual(a, b)) return new Response("Não autorizado", { status: 401 });

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return new Response("Push não configurado", { status: 503 });
  webpush.setVapidDetails("mailto:contato.clientiva@gmail.com", pub, priv);

  const corpo = await req.json().catch(() => null) as { subs?: { endpoint: string; p256dh: string; auth: string }[]; titulo?: string; corpo?: string; link?: string } | null;
  if (!corpo?.subs?.length) return new Response("ok");
  const link = typeof corpo.link === "string" && corpo.link.startsWith("/") ? corpo.link : "/";
  const carga = JSON.stringify({ titulo: String(corpo.titulo ?? "Clientiva").slice(0, 140), corpo: String(corpo.corpo ?? "").slice(0, 300), link });
  await Promise.allSettled(corpo.subs.slice(0, 10).filter((s) => endpointValido(s.endpoint)).map((s) =>
    webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, carga, { TTL: 3600 })));
  return new Response("ok");
}

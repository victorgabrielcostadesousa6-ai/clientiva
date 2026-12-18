import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

// Webhook do WhatsApp Cloud API (Meta). Só funciona quando as variáveis META_APP_SECRET,
// WHATSAPP_VERIFY_TOKEN e WHATSAPP_RPC_SEGREDO estiverem configuradas na Vercel.

// Confirmação do endereço, feita uma vez pela Meta ao cadastrar o webhook
export async function GET(req: Request) {
  const u = new URL(req.url);
  const token = process.env.WHATSAPP_VERIFY_TOKEN ?? "";
  if (token && u.searchParams.get("hub.mode") === "subscribe" && u.searchParams.get("hub.verify_token") === token) {
    return new Response(u.searchParams.get("hub.challenge") ?? "", { status: 200 });
  }
  return new Response("Não autorizado", { status: 403 });
}

type Valor = {
  metadata?: { phone_number_id?: string };
  contacts?: { wa_id?: string; profile?: { name?: string } }[];
  messages?: { id: string; from: string; type: string; text?: { body?: string } }[];
  statuses?: { id: string; status: string }[];
};

export async function POST(req: Request) {
  const segredoApp = process.env.META_APP_SECRET ?? "";
  const rpcSegredo = process.env.WHATSAPP_RPC_SEGREDO ?? "";
  if (!segredoApp || !rpcSegredo) return new Response("WhatsApp não configurado", { status: 503 });

  const bruto = await req.text();
  const assinatura = req.headers.get("x-hub-signature-256") ?? "";
  const esperada = "sha256=" + createHmac("sha256", segredoApp).update(bruto).digest("hex");
  const a = Buffer.from(assinatura), b = Buffer.from(esperada);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return new Response("Assinatura inválida", { status: 401 });

  const corpo = JSON.parse(bruto || "{}") as { entry?: { changes?: { value?: Valor }[] }[] };
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  for (const e of corpo.entry ?? []) {
    for (const c of e.changes ?? []) {
      const v = c.value;
      if (!v) continue;
      const nomes = new Map((v.contacts ?? []).map((x) => [x.wa_id ?? "", x.profile?.name ?? ""]));
      for (const m of v.messages ?? []) {
        const texto = m.type === "text" ? m.text?.body ?? "" : `[${m.type}] mensagem sem texto: abra o WhatsApp para ver`;
        await supabase.rpc("whatsapp_receber", {
          p_segredo: rpcSegredo, p_phone_number_id: v.metadata?.phone_number_id ?? "", p_wa_id: m.from,
          p_nome: nomes.get(m.from) ?? "", p_texto: texto, p_externo: m.id,
        });
      }
      for (const s of v.statuses ?? []) {
        await supabase.rpc("whatsapp_status", { p_segredo: rpcSegredo, p_externo: s.id, p_status: s.status === "sent" ? "enviada" : s.status === "delivered" ? "entregue" : s.status === "read" ? "lida" : "falhou" });
      }
    }
  }
  return new Response("ok");
}

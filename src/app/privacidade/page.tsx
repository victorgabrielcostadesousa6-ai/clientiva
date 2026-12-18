import Link from "next/link";

export const metadata = { title: "Política de privacidade · Clientiva" };

export default function Privacidade() {
  return (
    <main className="mx-auto max-w-2xl p-6 py-12 leading-relaxed">
      <Link href="/login" className="text-sm text-bronze underline">← Voltar</Link>
      <h1 className="mb-2 mt-4 text-3xl font-semibold">Política de privacidade</h1>
      <p className="mb-6 text-sm text-grafite/70">Modelo inicial. Revisar com assessoria jurídica antes do primeiro cliente pagante. Última atualização: dezembro de 2026.</p>
      <h2 className="mt-6 text-base font-semibold">Quais dados tratamos</h2>
      <p>Dados de quem usa o sistema (nome, e-mail, papel na empresa) e dados que cada empresa cadastra sobre seus contatos e negócios (nome, telefone, e-mail, observações, histórico de relacionamento).</p>
      <h2 className="mt-6 text-base font-semibold">Para quê</h2>
      <p>Apenas para fornecer o serviço de CRM à empresa. Não vendemos nem compartilhamos dados para publicidade.</p>
      <h2 className="mt-6 text-base font-semibold">Onde ficam</h2>
      <p>Os dados ficam armazenados em provedores de infraestrutura (Supabase e Vercel), com acesso restrito por empresa e conexão criptografada.</p>
      <h2 className="mt-6 text-base font-semibold">Seus direitos (LGPD)</h2>
      <p>Você pode pedir acesso, correção, portabilidade ou exclusão dos seus dados. No caso de contatos cadastrados por uma empresa, o pedido deve ser feito à própria empresa, que é a controladora desses dados.</p>
      <h2 className="mt-6 text-base font-semibold">Segurança</h2>
      <p>Cada empresa só acessa os próprios dados (isolamento no banco de dados), e o acesso exige login. Incidentes relevantes serão comunicados conforme a lei.</p>
      <h2 className="mt-6 text-base font-semibold">Contato</h2>
      <p>contato.clientiva@gmail.com</p>
    </main>
  );
}

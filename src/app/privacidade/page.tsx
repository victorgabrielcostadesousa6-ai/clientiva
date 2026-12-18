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
      <h2 className="mt-6 text-base font-semibold">Base legal e consentimento</h2>
      <p>Nos formulários e no chat públicos pedimos o aceite expresso da pessoa. Guardamos a data, o texto aceito e a versão desta política. Empresas que importam contatos devem ter uma base legal para isso (consentimento, execução de contrato, legítimo interesse ou obrigação legal) e podem registrá-la no cadastro do contato.</p>
      <h2 className="mt-6 text-base font-semibold">Onde ficam</h2>
      <p>Os dados ficam armazenados em provedores de infraestrutura (Supabase e Vercel), em servidores no Brasil (São Paulo), com acesso restrito por empresa e conexão criptografada.</p>
      <h2 className="mt-6 text-base font-semibold">Seus direitos (LGPD)</h2>
      <p>Você pode pedir acesso, correção, portabilidade ou exclusão dos seus dados. No caso de contatos cadastrados por uma empresa, o pedido deve ser feito à própria empresa, que é a controladora desses dados.</p>
      <h2 className="mt-6 text-base font-semibold">Segurança</h2>
      <p>Cada empresa só acessa os próprios dados (isolamento no banco de dados), e o acesso exige login. Oferecemos verificação em duas etapas, desconexão automática após 30 minutos sem uso e um registro de atividades (quem criou, alterou, apagou ou exportou dados), guardado por 12 meses. A anonimização de um contato remove nome, telefone, e-mail, CPF/CNPJ, observações, histórico e conversas. Incidentes relevantes serão comunicados conforme a lei.</p>
      <h2 className="mt-6 text-base font-semibold">Contato</h2>
      <p>contato.clientiva@gmail.com</p>
    </main>
  );
}

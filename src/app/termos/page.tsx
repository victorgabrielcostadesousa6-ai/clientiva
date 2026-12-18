import Link from "next/link";

export const metadata = { title: "Termos de uso · Clientiva" };

export default function Termos() {
  return (
    <main className="mx-auto max-w-2xl p-6 py-12 leading-relaxed">
      <Link href="/login" className="text-sm text-bronze underline">← Voltar</Link>
      <h1 className="mb-2 mt-4 text-3xl font-semibold">Termos de uso</h1>
      <p className="mb-6 text-sm text-grafite/70">Modelo inicial. Revisar com assessoria jurídica antes do primeiro cliente pagante. Última atualização: dezembro de 2026.</p>
      <h2 className="mt-6 text-base font-semibold">1. O serviço</h2>
      <p>A Clientiva é um sistema online de CRM (gestão de contatos, funil de vendas e tarefas) oferecido a empresas. Cada empresa acessa apenas os próprios dados.</p>
      <h2 className="mt-6 text-base font-semibold">2. Conta e acesso</h2>
      <p>O acesso é pessoal e feito por convite. Quem usa a conta é responsável por manter a senha em sigilo e por tudo o que for feito com ela.</p>
      <h2 className="mt-6 text-base font-semibold">3. Dados da empresa</h2>
      <p>Os contatos e demais informações cadastradas pertencem à empresa cliente, que é a responsável por ter base legal para tratá-los (por exemplo, consentimento ou relação comercial) e por usá-los de acordo com a LGPD. A Clientiva atua como operadora desses dados.</p>
      <h2 className="mt-6 text-base font-semibold">4. Uso adequado</h2>
      <p>É proibido usar o sistema para spam, fraude, conteúdo ilegal ou para tentar acessar dados de outras empresas.</p>
      <h2 className="mt-6 text-base font-semibold">5. Disponibilidade e suporte</h2>
      <p>Trabalhamos para manter o serviço disponível, mas podem ocorrer interrupções para manutenção ou por falhas de terceiros. Mudanças relevantes serão comunicadas.</p>
      <h2 className="mt-6 text-base font-semibold">6. Encerramento</h2>
      <p>A empresa pode pedir o encerramento da conta e a exportação ou exclusão dos seus dados. A Clientiva pode suspender contas que violem estes termos.</p>
      <h2 className="mt-6 text-base font-semibold">7. Contato</h2>
      <p>Dúvidas: contato.clientiva@gmail.com</p>
    </main>
  );
}

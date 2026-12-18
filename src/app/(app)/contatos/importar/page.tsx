import Link from "next/link";
import { Importador } from "@/components/importador";

export default function Importar() {
  return (
    <>
      <Link href="/contatos" className="text-sm text-bronze underline">← Contatos</Link>
      <h1 className="mb-6 mt-2 text-4xl font-semibold">Importar contatos</h1>
      <Importador />
    </>
  );
}

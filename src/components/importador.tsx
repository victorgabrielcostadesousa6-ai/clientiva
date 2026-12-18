"use client";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { chaveTelefone, lerCsv } from "@/lib/csv";
import { importarContatos, verificarDuplicados, type LinhaImport } from "@/app/(app)/contatos/importar/actions";

const CAMPOS = [
  { id: "nome", nome: "Nome", pistas: ["nome", "name", "cliente", "contato"] },
  { id: "telefone", nome: "Telefone", pistas: ["telefone", "celular", "whatsapp", "fone", "phone"] },
  { id: "email", nome: "E-mail", pistas: ["email", "e-mail", "mail"] },
  { id: "origem", nome: "Origem", pistas: ["origem", "fonte", "source", "canal"] },
  { id: "tags", nome: "Tags", pistas: ["tags", "tag", "etiquetas"] },
  { id: "documento", nome: "CPF ou CNPJ", pistas: ["cpf", "cnpj", "documento"] },
  { id: "razao", nome: "Razão social (empresa)", pistas: ["razão", "razao", "empresa", "company"] },
] as const;
type CampoId = (typeof CAMPOS)[number]["id"];

const caixa = "rounded-lg border border-linha bg-white px-3 py-2 text-sm outline-none focus:border-champanhe";

export function Importador() {
  const [linhas, setLinhas] = useState<string[][]>([]);
  const [mapa, setMapa] = useState<Record<CampoId, number>>({ nome: -1, telefone: -1, email: -1, origem: -1, tags: -1, documento: -1, razao: -1 });
  const [dups, setDups] = useState<{ telefones: Set<string>; emails: Set<string> } | null>(null);
  const [incluirDup, setIncluirDup] = useState(false);
  const [resultado, setResultado] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  const cabecalho = linhas[0] ?? [];
  const dados = linhas.slice(1);

  async function aoEscolher(e: React.ChangeEvent<HTMLInputElement>) {
    const arq = e.target.files?.[0];
    if (!arq) return;
    let l: string[][];
    try {
      if (/\.xlsx$/i.test(arq.name)) {
        const { default: lerXlsx } = await import("read-excel-file/browser");
        const linhasX = (await lerXlsx(arq))[0]?.data ?? [];
        l = linhasX.map((r) => r.map((c) => (c == null ? "" : c instanceof Date ? c.toISOString().slice(0, 10) : String(c))));
      } else l = lerCsv(await arq.text());
    } catch { setResultado("Não consegui ler este arquivo. Use .csv ou .xlsx (Excel) e tente de novo."); return; }
    l = l.filter((r) => r.some((c) => c.trim() !== ""));
    setLinhas(l); setResultado(null); setDups(null);
    // Adivinha as colunas pelo título
    const novo = { nome: -1, telefone: -1, email: -1, origem: -1, tags: -1, documento: -1, razao: -1 } as Record<CampoId, number>;
    for (const c of CAMPOS) novo[c.id] = (l[0] ?? []).findIndex((h) => c.pistas.some((p) => h.trim().toLowerCase().includes(p)));
    setMapa(novo);
  }

  const registros: LinhaImport[] = useMemo(() => dados.map((r) => ({
    nome: mapa.nome >= 0 ? (r[mapa.nome] ?? "") : "",
    telefone: mapa.telefone >= 0 ? (r[mapa.telefone] ?? "") : "",
    email: mapa.email >= 0 ? (r[mapa.email] ?? "") : "",
    origem: mapa.origem >= 0 ? (r[mapa.origem] ?? "") : "",
    tags: mapa.tags >= 0 ? (r[mapa.tags] ?? "") : "",
    documento: mapa.documento >= 0 ? (r[mapa.documento] ?? "") : "",
    razao: mapa.razao >= 0 ? (r[mapa.razao] ?? "") : "",
  })), [dados, mapa]);

  // Marca cada linha: sem nome, duplicada na empresa, duplicada dentro do arquivo
  const analise = useMemo(() => {
    const vistos = new Set<string>();
    return registros.map((r) => {
      if (!r.nome.trim()) return "sem-nome" as const;
      const tk = r.telefone ? chaveTelefone(r.telefone) : "", ek = r.email.trim().toLowerCase();
      const naEmpresa = (tk && dups?.telefones.has(tk)) || (ek && dups?.emails.has(ek));
      const noArquivo = (tk && vistos.has("t" + tk)) || (ek && vistos.has("e" + ek));
      if (tk) vistos.add("t" + tk);
      if (ek) vistos.add("e" + ek);
      return naEmpresa ? ("duplicada" as const) : noArquivo ? ("repetida" as const) : ("ok" as const);
    });
  }, [registros, dups]);

  const total = registros.length;
  const semNome = analise.filter((a) => a === "sem-nome").length;
  const duplicadas = analise.filter((a) => a === "duplicada" || a === "repetida").length;
  const aImportar = analise.filter((a) => a === "ok" || (incluirDup && (a === "duplicada" || a === "repetida"))).length;

  function checar() {
    iniciar(async () => {
      const r = await verificarDuplicados(
        registros.map((x) => x.telefone).filter(Boolean).map(chaveTelefone),
        registros.map((x) => x.email.trim().toLowerCase()).filter(Boolean),
      );
      setDups({ telefones: new Set(r.telefones.map(chaveTelefone)), emails: new Set(r.emails.map((e) => e.toLowerCase())) });
    });
  }

  function importar() {
    const lista = registros.filter((_, i) => analise[i] === "ok" || (incluirDup && (analise[i] === "duplicada" || analise[i] === "repetida")));
    iniciar(async () => {
      const r = await importarContatos(lista);
      setResultado(r.erro ? `${r.importados} importados. ${r.erro}` : `${r.importados} contatos importados com sucesso.`);
      setLinhas([]); setDups(null);
    });
  }

  return (
    <div className="max-w-3xl">
      {resultado && (
        <p className="mb-4 rounded-lg bg-salvia/40 px-4 py-2 text-sm">{resultado} <Link href="/contatos" className="underline">Ver contatos</Link></p>
      )}
      <p className="mb-2 text-sm">1. Escolha uma planilha <strong>.xlsx</strong> (Excel) ou <strong>.csv</strong>. A primeira linha deve ter os títulos das colunas. Até 2.000 contatos por vez.</p>
      <input type="file" accept=".csv,text/csv,.xlsx" onChange={aoEscolher} className="mb-2 text-sm" />
      <p className="mb-6 text-xs text-suave"><a className="text-bronze underline" href={"data:text/csv;charset=utf-8," + encodeURIComponent("\uFEFFnome;telefone;email;origem;tags;cpf ou cnpj;razão social\nMaria Souza;(65) 99999-0000;maria@exemplo.com;Instagram;vip;123.456.789-00;\n")} download="modelo-contatos-clientiva.csv">Baixar planilha modelo</a></p>

      {dados.length > 0 && (
        <>
          <p className="mb-2 text-sm">2. Confira quais colunas do arquivo correspondem a cada campo:</p>
          <div className="mb-6 grid gap-3 sm:grid-cols-2">
            {CAMPOS.map((c) => (
              <label key={c.id} className="text-sm">
                {c.nome}{c.id === "nome" && " *"}
                <select value={mapa[c.id]} onChange={(e) => { setMapa({ ...mapa, [c.id]: Number(e.target.value) }); setDups(null); }} className={`${caixa} mt-1 w-full`}>
                  <option value={-1}>— não importar —</option>
                  {cabecalho.map((h, i) => <option key={i} value={i}>{h || `Coluna ${i + 1}`}</option>)}
                </select>
              </label>
            ))}
          </div>

          <p className="mb-2 text-sm">3. Prévia (primeiras 8 linhas de {total}):</p>
          <div className="mb-4 overflow-x-auto rounded-xl border border-linha bg-white shadow-[0_1px_2px_rgba(45,44,51,0.05)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-areia"><tr><th className="p-2">Situação</th>{CAMPOS.slice(0, 5).map((c) => <th key={c.id} className="p-2">{c.nome}</th>)}</tr></thead>
              <tbody>
                {registros.slice(0, 8).map((r, i) => (
                  <tr key={i} className="border-t border-linha">
                    <td className="p-2">{analise[i] === "ok" ? "✓ novo" : analise[i] === "sem-nome" ? "sem nome" : analise[i] === "repetida" ? "repetida no arquivo" : "já existe"}</td>
                    <td className="p-2">{r.nome}</td><td className="p-2">{r.telefone}</td><td className="p-2">{r.email}</td><td className="p-2">{r.origem}</td><td className="p-2">{r.tags}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {!dups ? (
            <button onClick={checar} disabled={pendente || mapa.nome < 0} className="rounded-lg bg-champanhe px-5 py-2.5 text-sm font-medium text-grafite disabled:opacity-60">
              {pendente ? "Verificando..." : "Verificar duplicados"}
            </button>
          ) : (
            <>
              <p className="mb-3 text-sm">
                <strong>{aImportar}</strong> serão importados · {duplicadas} duplicados {incluirDup ? "(incluídos)" : "(ignorados)"} · {semNome} sem nome (ignorados).
              </p>
              {duplicadas > 0 && (
                <label className="mb-3 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={incluirDup} onChange={(e) => setIncluirDup(e.target.checked)} /> Importar também os duplicados
                </label>
              )}
              <button onClick={importar} disabled={pendente || aImportar === 0} className="rounded-lg bg-champanhe px-5 py-2.5 text-sm font-medium text-grafite disabled:opacity-60">
                {pendente ? "Importando..." : `Importar ${aImportar} contatos`}
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}

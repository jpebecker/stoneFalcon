// A aba "Por quê" de uma execução: o recibo de decisão em passos numerados, para ler, baixar ou imprimir.
import { useQuery } from "@tanstack/react-query";
import { api, type PassoRecibo, type Recibo } from "../api/cliente";
import { NOME_STATUS, NOME_TIPO, quando } from "./formato";

const OPERADOR: Record<string, string> = { igual: "é igual a", contem: "contém", maior: "é maior que" };
const texto = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));
const CAIXA = "mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded-lg bg-papel p-2 text-xs [overflow-wrap:anywhere] print:max-h-none";

function baixar(r: Recibo) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: `recibo-${r.execucao}.json` });
  a.click();
  URL.revokeObjectURL(url);
}

function Item({ numero, titulo, children }: { numero: number; titulo: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3 break-inside-avoid">
      <span aria-hidden="true" className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-linha bg-papel text-xs font-bold">{numero}</span>
      <div className="min-w-0 flex-1 text-sm"><h3 className="font-semibold">{titulo}</h3>{children}</div>
    </li>
  );
}

function Passo({ p }: { p: PassoRecibo }) {
  return (
    <>
      <p className="text-xs text-tinta-3">{NOME_TIPO[p.tipo] ?? p.tipo} · {NOME_STATUS[p.status] ?? p.status}{p.agente ? ` · agente ${p.agente.nome} v${p.agente.versao}` : ""}</p>
      {p.motivo && <p className="mt-1 text-alerta">{p.motivo}</p>}
      {p.modelo && <p className="mt-1">Modelo <b>{p.modelo}</b>: {p.motivos_modelo.join("; ")}</p>}
      {p.ferramentas.map((f, i) => (
        <p key={i} className="mt-1">
          Ferramenta <b>{f.conector}</b> {f.ok ? "liberada" : "não executou"}
          {f.permissao ? ` para ${f.permissao.pessoa} (área ${f.permissao.area}, nível ${f.permissao.nivel}), dado ${f.permissao.classificacao}` : " (permissão não registrada nesta execução)"}
          {f.erro ? `: ${f.erro}` : ""}{f.marcadores ? ` · ${f.marcadores} marcador(es)` : ""}{f.suspeitas ? ` · ${f.suspeitas} suspeita(s) de instrução no dado` : ""}
        </p>
      ))}
      {p.condicao && (
        <div className="mt-1">
          <p>Regra: <b>{p.condicao.fonte}</b> {OPERADOR[p.condicao.operador] ?? p.condicao.operador} “{p.condicao.esperado}” → <b>{p.condicao.resultado === "sim" ? "sim" : "não"}</b>. Valor visto:</p>
          <pre className={CAIXA}>{texto(p.condicao.visto)}</pre>
        </div>
      )}
      {p.aprovacoes.map((a) => <p key={a.quando} className="mt-1 font-medium">Ação {a.decisao === "aprovado" ? "aprovada" : "recusada"} por {a.quem} em {quando(a.quando)}</p>)}
      {p.dados_removidos > 0 && <p className="mt-1">Guardrail de saída removeu {p.dados_removidos} dado(s).</p>}
      {p.saida != null && !p.condicao && <pre className={CAIXA}>{texto(p.saida)}</pre>}
    </>
  );
}

export default function PorQue({ id }: { id: string }) {
  const q = useQuery({ queryKey: ["recibo", id], queryFn: () => api<Recibo>(`/execucoes/${id}/recibo`) });
  if (q.isError) return <p className="text-erro">{(q.error as Error).message}</p>;
  const r = q.data;
  if (!r) return <p className="text-tinta-3">Montando o recibo…</p>;
  const selo = r.integro === null ? ["bg-papel text-tinta-2", "Sem hash na trilha (em aberto, antiga ou de demonstração)"]
    : r.integro ? ["bg-pedra-fundo text-pedra-forte", "✓ Confere com a trilha"] : ["bg-erro-fundo text-erro", "✕ Diferente do que a trilha guardou"];
  return (
    <section className="caixa space-y-4 p-5 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg">Em que a execução se baseou</h2>
          <span className={"selo whitespace-normal " + selo[0]} role="status">{selo[1]}</span>
        </div>
        <div className="flex gap-2 print:hidden">
          <button type="button" className="botao-claro" onClick={() => baixar(r)}>Baixar JSON</button>
          <button type="button" className="botao-claro" onClick={() => window.print()}>Imprimir</button>
        </div>
      </div>
      <ol className="space-y-4">
        <Item numero={1} titulo="Quem disparou e com que entrada">
          <p>{r.disparada_por} em {quando(r.inicio)} · {r.marcadores_na_entrada} dado(s) pessoal(is) trocado(s) por marcador{r.simulado ? " · modo simulado" : ""}</p>
          <pre className={CAIXA}>{JSON.stringify(r.entrada, null, 2)}</pre>
        </Item>
        <Item numero={2} titulo="O que rodou">
          <p>{r.dono.nome}{r.dono.versao ? ` · versão ${r.dono.versao}` : " · rascunho"}</p>
          <p className="text-xs text-tinta-3">Hash do desenho executado: {r.hash_blueprint}</p>
        </Item>
        {r.passos.map((p) => <Item key={p.id} numero={p.numero + 2} titulo={p.titulo}><Passo p={p} /></Item>)}
        <Item numero={r.passos.length + 3} titulo={"Desfecho: " + (NOME_STATUS[r.status] ?? r.status)}>
          {r.motivo && <p className="text-alerta">{r.motivo}</p>}
          {r.resultado && <pre className={CAIXA}>{r.resultado}</pre>}
          <p className="mt-1 text-xs text-tinta-3">Execução {r.execucao} · hash do recibo {r.hash}</p>
        </Item>
      </ol>
    </section>
  );
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, type Comparativo, type Persona, type ResumoFinancas } from "../api/cliente";
import SeloSimulado from "../components/SeloSimulado";
import Uso from "../components/Uso";
import { usePiloto } from "../components/Piloto";
import Vazio from "../components/falcao/Vazio";
import { BarrasEmpilhadas } from "../components/Graficos";
import { num, pct, reais, reaisCurto } from "../components/formato";
import { correcao } from "../components/FluxoAntesDepois";

function Tile({ rotulo, valor, nota }: { rotulo: string; valor: string; nota?: string }) {
  return (
    <div className="caixa p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-tinta-3">{rotulo}</div>
      <div className="mt-1 font-titulo text-2xl font-semibold">{valor}</div>
      {nota && <div className="mt-0.5 text-xs text-tinta-3">{nota}</div>}
    </div>
  );
}

const CORES_PROVEDOR: Record<string, string> = {
  anthropic: "var(--serie-1)", google: "var(--serie-2)", openai: "var(--serie-3)", deepseek: "var(--serie-4)", xai: "var(--serie-5)",
};

/** "E se tudo rodasse em X?": o mesmo consumo do período, cobrado pela tabela do modelo escolhido. */
function ECompara({ dias }: { dias: number }) {
  const [alvo, setAlvo] = useState("");
  const q = useQuery({ queryKey: ["financas", "comparativo", dias], queryFn: () => api<Comparativo>("/financas/comparativo?dias=" + dias) });
  const c = q.data;
  const cenario = c?.cenarios.find((x) => x.chave === alvo);
  return (
    <section className="caixa p-5">
      <h2 className="text-lg">E se tudo rodasse em um só modelo?</h2>
      <p className="mt-1 text-sm text-tinta-2">Mesmo consumo de tokens dos últimos {dias} dias, cobrado pela tabela pública de cada modelo.</p>
      {c && (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className="text-sm" htmlFor="alvo-modelo">Modelo</label>
            <select id="alvo-modelo" className="campo w-auto" value={alvo} onChange={(e) => setAlvo(e.target.value)}>
              <option value="">Escolha…</option>
              {c.cenarios.map((x) => <option key={x.chave} value={x.chave}>{x.modelo} ({x.provedor_nome}){x.simulado ? " · simulado" : ""}</option>)}
            </select>
            {cenario && (
              <p className="text-sm" aria-live="polite">
                Custo no período: <b>{reais(cenario.custo_brl)}</b> contra <b>{reais(c.atual_brl)}</b> de hoje
                {cenario.variacao_pct !== null && <> ({cenario.variacao_pct <= 0 ? "" : "+"}{(cenario.variacao_pct * 100).toLocaleString("pt-BR", { maximumFractionDigits: 0 })}%)</>}
                {cenario.simulado && <SeloSimulado className="ml-2" />}
              </p>
            )}
          </div>
          <p className="mt-2 text-xs text-tinta-3">{c.aviso}</p>
        </>
      )}
    </section>
  );
}

function Orcamento({ uso, gasto, limite, editavel, aoMudar }: {
  uso: number | null; gasto: number; limite: number; editavel: boolean; aoMudar: (v: number) => void;
}) {
  const f = Math.min(uso ?? 0, 1);
  const cor = (uso ?? 0) >= 1 ? "bg-erro" : (uso ?? 0) >= 0.8 ? "bg-alerta" : "bg-pedra";
  return (
    <div className="min-w-[160px]">
      <div className="h-1.5 overflow-hidden rounded-full bg-linha"><div className={"h-full rounded-full " + cor} style={{ width: `${f * 100}%` }} /></div>
      <div className="mt-1 flex items-center justify-between gap-2 text-xs text-tinta-3">
        <span>{reais(gasto)} de</span>
        {editavel ? (
          <input type="number" min={0} step={10} defaultValue={limite} aria-label="Orçamento mensal (R$)"
            className="w-20 rounded border border-linha px-1 py-0.5 text-right"
            onBlur={(e) => Number(e.target.value) !== limite && aoMudar(Number(e.target.value))} />
        ) : <span>{reais(limite)}</span>}
      </div>
    </div>
  );
}

export default function Financas({ pessoa }: { pessoa: Persona }) {
  const qc = useQueryClient();
  const [dias, setDias] = useState(30);
  const [busca, setBusca] = useSearchParams();
  const aba = busca.get("aba") === "uso" ? "uso" : "custos";
  const [exportado, setExportado] = useState<string | null>(null);
  const q = useQuery({ queryKey: ["financas", dias], queryFn: () => api<ResumoFinancas>("/financas/resumo?dias=" + dias) });
  const gestor = pessoa.papeis.includes("gestor_ia");
  const piloto = usePiloto();
  const orcamento = useMutation({
    mutationFn: ({ id, valor, tipo }: { id: string; valor: number; tipo: string }) => api(`/${tipo === "processo" ? "processos" : "agentes"}/${id}/orcamento`, { valor_brl: valor }, "PUT"),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["financas"] }),
  });
  const exportar = useMutation({
    mutationFn: () => api<{ arquivo: { nome: string }; linhas: number }>(`/financas/exportar-planilha?dias=${dias}`, {}),
    onSuccess: (x) => setExportado(x.arquivo.nome),
  });
  const gerar = useMutation({
    mutationFn: () => api("/demo/historico", {}),
    onSuccess: () => qc.invalidateQueries(),
  });
  const r = q.data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Finanças</h1>
          <p className="mt-1 text-tinta-2">Quanto os agentes custam e quanto devolvem, calculado das execuções registradas.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-linha bg-folha p-0.5 text-sm">
            {[7, 30, 90].map((d) => (
              <button key={d} onClick={() => setDias(d)} className={"rounded-md px-3 py-1 " + (dias === d ? "bg-tinta text-white" : "text-tinta-2")}>{d} dias</button>
            ))}
          </div>
          <Link to="/financas/calculadora" className="botao-claro">Calculadora de investimento</Link>
          {gestor && <button className="botao-claro" disabled={exportar.isPending} onClick={() => exportar.mutate()}>{exportar.isPending ? "Exportando…" : "Exportar para planilha"}</button>}
        </div>
      </div>

      {exportar.isError && <p className="text-sm text-erro" role="alert">{(exportar.error as Error).message}</p>}
      {exportado && (
        <p className="rounded-caixa border border-pedra/40 bg-pedra-fundo px-4 py-2 text-sm" role="status">
          Planilha <b>{exportado}</b> criada. <Link to="/plugins/arquivos" className="font-semibold text-pedra-forte underline">Ver e baixar no plugin Arquivos e Planilhas</Link>
        </p>
      )}

      {r?.tem_demo && (
        <p className="rounded-caixa border border-alerta/40 bg-alerta-fundo/60 px-4 py-2 text-sm">
          Inclui <b>histórico de demonstração</b> (cenário gerado, não é medição). {gestor && !piloto && (
            <button className="font-semibold underline" onClick={() => gerar.mutate()}>Gerar de novo</button>)}
        </p>
      )}
      {r && !r.tem_demo && r.execucoes === 0 && gestor && (
        <button className="botao-claro" onClick={() => gerar.mutate()}>Gerar histórico de demonstração</button>
      )}

      <div className="flex gap-2" role="tablist" aria-label="Seções de Finanças">
        {([["custos", "Custos e retorno"], ["uso", "Uso"]] as const).map(([chave, rotulo]) => (
          <button key={chave} type="button" role="tab" aria-selected={aba === chave} onClick={() => setBusca(chave === "uso" ? { aba: chave } : {}, { replace: true })}
            className={aba === chave ? "botao-pedra" : "botao-claro"}>{rotulo}</button>
        ))}
      </div>

      {aba === "uso" && <Uso dias={dias} />}

      {r && aba === "custos" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Tile rotulo="Execuções" valor={num(r.execucoes)} nota={`últimos ${r.dias} dias`} />
            <Tile rotulo="Custo em modelos" valor={reais(r.custo_brl)} nota={`sem o roteador seriam ${reais(r.custo_sem_roteador_brl)}`} />
            <Tile rotulo="Economia do roteador" valor={pct(r.economia_roteador_pct)} nota="vs. mandar tudo ao modelo forte" />
            <Tile rotulo="Valor do tempo liberado" valor={reaisCurto(r.ganho_brl)} nota="só execuções concluídas · premissas a validar" />
          </div>

          <section className="caixa p-5">
            <BarrasEmpilhadas titulo="Custo por dia, por modelo" dados={r.por_dia}
              rotulo={(d) => d.dia.slice(8, 10) + "/" + d.dia.slice(5, 7)} formatar={(v) => reais(v)}
              formatarEixo={(v) => "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              series={r.por_provedor.map((p) => ({ chave: p.provedor + "_brl", nome: p.provedor_nome + (p.simulado ? " (simulado)" : ""), cor: CORES_PROVEDOR[p.provedor] ?? "var(--serie-6)" }))} />
          </section>

          <section className="caixa overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="px-4 pt-4 text-left text-lg font-semibold">Gasto no período, por provedor e por modelo</caption>
              <thead className="text-left text-xs uppercase tracking-wide text-tinta-3">
                <tr><th className="px-4 py-2.5">Provedor · modelo</th><th className="px-4 py-2.5 text-right">Chamadas</th><th className="px-4 py-2.5 text-right">Custo</th></tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {r.por_provedor.map((p) => (
                  <tr key={p.provedor} className="bg-papel/60 font-semibold">
                    <td className="px-4 py-2">{p.provedor_nome}{p.simulado && <SeloSimulado className="ml-2" />}</td>
                    <td className="px-4 py-2 text-right">{num(p.chamadas)}</td><td className="px-4 py-2 text-right">{reais(p.custo_brl)}</td>
                  </tr>
                ))}
                {r.por_modelo.map((m) => (
                  <tr key={m.chave}>
                    <td className="px-4 py-2 pl-8 text-tinta-2">{m.modelo}</td>
                    <td className="px-4 py-2 text-right text-tinta-2">{num(m.chamadas)}</td><td className="px-4 py-2 text-right text-tinta-2">{reais(m.custo_brl)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <ECompara dias={dias} />

          <section className="caixa overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-papel text-left text-xs uppercase tracking-wide text-tinta-3">
                <tr>
                  <th className="px-4 py-2.5">Processo / agente</th><th className="px-4 py-2.5 text-right">Execuções</th>
                  <th className="px-4 py-2.5 text-right">Custo</th><th className="px-4 py-2.5 text-right">Custo/execução</th>
                  <th className="px-4 py-2.5 text-right">Horas liberadas</th><th className="px-4 py-2.5 text-right">Valor gerado</th>
                  <th className="px-4 py-2.5 text-right">Retorno</th><th className="px-4 py-2.5">Orçamento do mês</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {r.por_agente.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5"><Link to={(a.tipo === "processo" ? "/processos/" : "/agentes/") + a.id} className="font-medium hover:text-pedra-forte">{a.nome}</Link>
                      <div className="text-xs text-tinta-3">{a.tipo === "processo" ? "processo" : "agente"} · {a.area} · {num(a.minutos_manual)} min à mão</div>
                      {a.origem_medicao && <div className="text-xs text-alerta">{correcao(a.minutos_declarado, a.minutos_manual, a.origem_medicao)}</div>}
                      {a.agentes && a.agentes.length > 0 && (
                        <details className="mt-1 text-xs text-tinta-2">
                          <summary className="cursor-pointer text-pedra-forte">Agentes dentro do processo</summary>
                          <ul className="mt-1 space-y-0.5">{a.agentes.map((x) => (
                            <li key={x.id}><Link to={"/agentes/" + x.id} className="hover:text-pedra-forte">{x.nome}</Link> · {num(x.execucoes)} execuções · {reais(x.custo_brl)}</li>
                          ))}</ul>
                        </details>
                      )}</td>
                    <td className="px-4 py-2.5 text-right">{num(a.execucoes)}<div className="text-xs text-tinta-3">{num(a.concluidas)} concluídas</div></td>
                    <td className="px-4 py-2.5 text-right">{reais(a.custo_brl)}</td>
                    <td className="px-4 py-2.5 text-right">{reais(a.custo_medio_brl)}</td>
                    <td className="px-4 py-2.5 text-right">{num(a.horas_liberadas)} h</td>
                    <td className="px-4 py-2.5 text-right">{reaisCurto(a.ganho_brl)}</td>
                    <td className="px-4 py-2.5 text-right font-semibold">{a.roi == null ? "—" : num(a.roi) + "×"}</td>
                    <td className="px-4 py-2.5">
                      <Orcamento uso={a.uso_orcamento} gasto={a.gasto_mes_brl} limite={a.orcamento_mensal_brl}
                        editavel={gestor} aoMudar={(v) => orcamento.mutate({ id: a.id, valor: v, tipo: a.tipo })} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {r.por_agente.length === 0 && (
              <Vazio caixa={false}>
                Sem custo para mostrar ainda. Publique um agente e rode uma vez: o custo aparece aqui.
                {pessoa.papeis.includes("criador") && <Link to="/estudio" className="botao-pedra ml-3">Criar agente</Link>}
              </Vazio>
            )}
          </section>
          <p className="text-xs text-tinta-3">
            Valor gerado = execuções concluídas × (minutos à mão − {String(r.premissas?.minutos_revisao_humana ?? 2)} min de conferência) × R$ {String(r.premissas?.custo_hora ?? 45)}/h × {pct(Number(r.premissas?.aproveitamento ?? 0.5))} de aproveitamento.
            Escaladas não contam. Ao atingir o orçamento do mês, o agente para de executar (alerta aos 80%).
          </p>
        </>
      )}
    </div>
  );
}

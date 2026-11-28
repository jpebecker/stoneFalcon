// Aba "Uso" de Finanças (S06): adoção semanal por área, cota, uso por pessoa e o que mais roda.
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, type ResumoUso, type UsoArea } from "../api/cliente";
import { Origem } from "./FluxoAntesDepois";
import { usePiloto } from "./Piloto";
import { num, pct, reais } from "./formato";

/** Cor e texto pela distância da meta: vermelho só abaixo do equilíbrio, que é o que pede ação. */
function situacao(v: number, meta: number, equilibrio: number) {
  if (v >= meta) return { texto: "na meta", barra: "bg-pedra", letra: "text-pedra-forte" };
  if (v >= equilibrio) return { texto: "abaixo da meta", barra: "bg-alerta", letra: "text-alerta" };
  return { texto: "abaixo do equilíbrio", barra: "bg-erro", letra: "text-erro" };
}

function Adocao({ a, meta, equilibrio }: { a: UsoArea; meta: number; equilibrio: number }) {
  const topo = Math.max(meta * 1.4, ...a.semanas.map((x) => x.adocao ?? 0));
  const s = situacao(a.adocao ?? 0, meta, equilibrio);
  const alt = (v: number) => `${(v / topo) * 100}%`;
  return (
    <div className="caixa p-4">
      <h3 className="text-base">{a.nome}</h3>
      <p className={"font-titulo text-2xl font-semibold " + s.letra}>{pct(a.adocao)} <span className="text-sm">{s.texto}</span></p>
      <p className="text-xs text-tinta-3">{num(a.ativos)} de {num(a.elegiveis)} pessoas elegíveis nos últimos 7 dias</p>
      <div className="relative mt-3 h-24" role="img"
        aria-label={`Adoção semanal de ${a.nome}: ${a.semanas.map((x) => pct(x.adocao)).join(", ")}. Meta ${pct(meta)}, equilíbrio ${pct(equilibrio)}.`}>
        <div className="absolute inset-0 flex items-end gap-1">
          {a.semanas.map((x, i) => (
            <div key={x.fim} title={`Semana até ${x.fim.slice(8)}/${x.fim.slice(5, 7)}: ${pct(x.adocao)}`}
              className={"min-h-[2px] flex-1 rounded-t " + (i === a.semanas.length - 1 ? s.barra : "bg-tinta-3/40")}
              style={{ height: alt(x.adocao ?? 0) }} />
          ))}
        </div>
        {[[meta, "meta"], [equilibrio, "equilíbrio"]].map(([v, nome]) => (
          <div key={nome} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-tinta-3" style={{ bottom: alt(v as number) }}>
            <span className="absolute -top-4 left-0 text-[10px] text-tinta-3">{nome} {pct(v as number)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Uso({ dias }: { dias: number }) {
  const q = useQuery({ queryKey: ["uso", dias], queryFn: () => api<ResumoUso>("/financas/uso?dias=" + dias) });
  const u = q.data;
  const piloto = usePiloto();
  if (q.isError) return <p className="text-sm text-erro" role="alert">{(q.error as Error).message}</p>;
  if (!u) return <p className="text-sm text-tinta-3" role="status">Somando o uso…</p>;
  const origem = piloto ? "simulado · piloto" : u.tem_demo ? "simulado · histórico de demonstração" : "medido";
  return (
    <div className="space-y-6">
      {u.areas.length > 0 && (
        <section aria-label="Adoção semanal">
          <h2 className="text-lg">Adoção semanal: quem usou ÷ quem poderia usar</h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-tinta-2">
            <Origem texto={origem} /> <Origem texto="premissa · elegíveis do cadastro fictício, meta e equilíbrio" />
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {u.areas.map((a) => <Adocao key={a.area} a={a} meta={u.meta} equilibrio={u.equilibrio} />)}
          </div>
        </section>
      )}

      {u.areas.length > 0 && (
        <section className="caixa overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="px-4 pt-4 text-left text-lg font-semibold">Por área: execuções, custo e cota do mês</caption>
            <thead className="text-left text-xs uppercase tracking-wide text-tinta-3">
              <tr><th className="px-4 py-2.5">Área dona do processo</th><th className="px-4 py-2.5 text-right">Execuções</th>
                <th className="px-4 py-2.5 text-right">Custo</th><th className="px-4 py-2.5 text-right">Gasto do mês / cota</th></tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {u.areas.map((a) => (
                <tr key={a.area}>
                  <td className="px-4 py-2">{a.nome}</td><td className="px-4 py-2 text-right">{num(a.execucoes)}</td>
                  <td className="px-4 py-2 text-right">{reais(a.custo_brl)}</td>
                  <td className="px-4 py-2 text-right">{reais(a.gasto_mes_brl)} de {reais(a.cota_brl)}{a.cota_brl > 0 && ` (${pct(a.gasto_mes_brl / a.cota_brl)})`}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 pb-3 text-xs text-tinta-3">A cota da área é a soma dos orçamentos com corte dos processos e agentes publicados dela; ajuste cada um na aba Custos e retorno.</p>
        </section>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="caixa overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="px-4 pt-4 text-left text-lg font-semibold">{u.escopo === "proprio" ? "Seu uso" : "Por pessoa"} · {u.dias} dias</caption>
            <thead className="text-left text-xs uppercase tracking-wide text-tinta-3">
              <tr><th className="px-4 py-2.5">Pessoa</th><th className="px-4 py-2.5 text-right">Execuções</th><th className="px-4 py-2.5 text-right">Custo</th></tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {u.pessoas.map((x) => (
                <tr key={x.id}><td className="px-4 py-2">{x.nome}<div className="text-xs text-tinta-3">{x.area}</div></td>
                  <td className="px-4 py-2 text-right">{num(x.execucoes)}</td><td className="px-4 py-2 text-right">{reais(x.custo_brl)}</td></tr>
              ))}
            </tbody>
          </table>
          {u.pessoas.length === 0 && <p className="p-4 text-sm text-tinta-3">Nenhuma execução no período.</p>}
        </section>
        <section className="caixa overflow-x-auto">
          <table className="w-full text-sm">
            <caption className="px-4 pt-4 text-left text-lg font-semibold">Mais usados · {u.dias} dias</caption>
            <thead className="text-left text-xs uppercase tracking-wide text-tinta-3">
              <tr><th className="px-4 py-2.5">Processo / agente</th><th className="px-4 py-2.5 text-right">Execuções</th><th className="px-4 py-2.5 text-right">Custo</th></tr>
            </thead>
            <tbody className="divide-y divide-linha">
              {u.top.map((x) => (
                <tr key={x.id}><td className="px-4 py-2"><Link className="font-medium hover:text-pedra-forte" to={(x.tipo === "processo" ? "/processos/" : "/agentes/") + x.id}>{x.nome}</Link>
                  <div className="text-xs text-tinta-3">{x.tipo} · {x.area}</div></td>
                  <td className="px-4 py-2 text-right">{num(x.execucoes)}</td><td className="px-4 py-2 text-right">{reais(x.custo_brl)}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="px-4 py-3 text-sm text-tinta-2">
            <b>Criadores ativos</b> (criaram ou mudaram algo no período): {u.criadores.length ? `${u.criadores.length} · ${u.criadores.join(", ")}` : "nenhum"}.
          </p>
        </section>
      </div>
      <section className="caixa p-4 text-sm">
        <h2 className="text-lg">Tempo até o primeiro agente publicado</h2>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-tinta-2">Do primeiro passo no Estúdio até publicar (agente ou processo). <Origem texto="medido" /></p>
        {u.primeiro_publicado.length === 0 ? <p className="mt-2 text-tinta-3">Ninguém publicou desde o estado inicial da demonstração.</p> : (
          <ul className="mt-2 space-y-1">
            {u.primeiro_publicado.map((x) => <li key={x.id}><b>{x.nome}</b>: {x.minutos < 1 ? "menos de 1" : num(Math.round(x.minutos))} min</li>)}
          </ul>
        )}
      </section>
      <p className="text-xs text-tinta-3">Ativo = rodou ao menos uma execução na semana; teste de sandbox e rotina automática não contam.</p>
    </div>
  );
}

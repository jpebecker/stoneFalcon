// Tela de decisão do mês 9 (S10): contexto -> conflito -> recomendação, em um quadro 1600×900 que também se imprime.
// Storytelling com dados: título é conclusão, série principal na cor da marca e o resto em cinza, rótulo direto, sem legenda.
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { api, type Decisao as Dados, type SituacaoMeta } from "../api/cliente";
import FluxoAntesDepois, { Origem } from "../components/FluxoAntesDepois";
import { BotaoPiloto } from "../components/Piloto";
import { pct } from "../components/formato";

const SITUACAO: Record<SituacaoMeta, { simbolo: string; nome: string; cor: string }> = {
  meta: { simbolo: "✓", nome: "na meta", cor: "bg-pedra-fundo text-pedra-forte" },
  parcial: { simbolo: "!", nome: "abaixo da meta", cor: "bg-alerta-fundo text-alerta" },
  abaixo: { simbolo: "✕", nome: "pede ação", cor: "bg-erro-fundo text-erro" },
};

function Adocao({ a }: { a: NonNullable<Dados["adocao"]> }) {
  const L = 900, A = 400, esq = 20, dir = 250, topo = 20, base = 360;
  const n = a.series[0].pontos.length;
  const maximo = Math.max(a.meta * 1.4, ...a.series.flatMap((s) => s.pontos)) * 1.05;
  const x = (i: number) => esq + (i / (n - 1)) * (L - esq - dir);
  const y = (v: number) => base - (v / maximo) * (base - topo);
  const principal = a.series.find((s) => s.pontos[n - 1] >= a.meta) ?? a.series[0];
  const cruzou = principal.pontos.findIndex((v) => v >= a.meta);
  const ordem = [...a.series].sort((s) => (s === principal ? 1 : -1));   // a principal desenha por cima
  return (
    <svg viewBox={`0 0 ${L} ${A}`} width="100%" role="img"
      aria-label={`${a.titulo}. ${a.series.map((s) => `${s.nome}: ${pct(s.pontos[n - 1])}`).join(". ")}. Meta ${pct(a.meta)}, equilíbrio ${pct(a.equilibrio)}.`}>
      {[[a.meta, "meta"], [a.equilibrio, "equilíbrio"]].map(([v, nome]) => (
        <g key={nome}>
          <line x1={esq} x2={L - dir} y1={y(v as number)} y2={y(v as number)} stroke="rgb(var(--tinta-3))" strokeDasharray="6 6" />
          <text x={esq} y={y(v as number) - 6} fontSize="15" fill="rgb(var(--tinta-3))">{nome} {pct(v as number)}</text>
        </g>
      ))}
      {ordem.map((s) => {
        const cor = s === principal ? "rgb(var(--pedra))" : "rgb(var(--tinta-3))";
        return (
          <g key={s.nome}>
            <polyline fill="none" stroke={cor} strokeWidth={s === principal ? 5 : 3} points={s.pontos.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
            <circle cx={x(n - 1)} cy={y(s.pontos[n - 1])} r="6" fill={cor} />
            <text x={x(n - 1) + 14} y={y(s.pontos[n - 1]) + 6} fontSize="19" fontWeight="600" fill={cor}>{s.nome} {pct(s.pontos[n - 1])}</text>
          </g>
        );
      })}
      {cruzou > 0 && (
        <g>
          <circle cx={x(cruzou)} cy={y(principal.pontos[cruzou])} r="9" fill="none" stroke="rgb(var(--pedra))" strokeWidth="3" />
          <text x={x(cruzou) + 16} y={y(principal.pontos[cruzou]) + 28} fontSize="16" fill="rgb(var(--pedra-forte))">passou a meta na semana {cruzou + 1}</text>
        </g>
      )}
      <text x={esq} y={A - 12} fontSize="15" fill="rgb(var(--tinta-3))">semana 1</text>
      <text x={L - dir} y={A - 12} fontSize="15" textAnchor="end" fill="rgb(var(--tinta-3))">semana {n}</text>
    </svg>
  );
}

/** O quadro tem 1600×900 de verdade; na tela ele encolhe para caber, na impressão sai no tamanho cheio. */
function useZoom() {
  const ref = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    if (!ref.current) return;
    const o = new ResizeObserver(([e]) => setZoom(Math.min(1, e.contentRect.width / 1600)));
    o.observe(ref.current);
    return () => o.disconnect();
  });
  return { ref, zoom };
}

function Quadro({ d }: { d: Required<Dados> }) {
  const { ref, zoom } = useZoom();
  return (
    <div ref={ref} className="w-full">
      <section className="quadro-decisao caixa flex flex-col gap-5 overflow-hidden p-10" style={{ width: 1600, height: 900, zoom }} data-testid="quadro-decisao">
        <header>
          <p className="flex items-center gap-3 text-base text-tinta-2"><span className="selo bg-alerta text-white">Piloto simulado</span>{d.contexto}</p>
          <h1 className="mt-2 text-4xl">{d.big_idea}</h1>
          <p className="mt-1 text-2xl text-pedra-forte">{d.conclusao}</p>
        </header>
        <div className="grid min-h-0 flex-1 grid-cols-[1fr_640px] gap-8">
          <div className="min-w-0">
            <h2 className="mb-2 text-xl">{d.adocao.titulo}</h2>
            <Adocao a={d.adocao} />
          </div>
          <div>
            <h2 className="mb-2 text-xl">{d.titulo_metas}</h2>
            <table className="w-full text-base">
              <thead className="text-left text-sm uppercase tracking-wide text-tinta-3">
                <tr><th className="py-1 pr-2">Meta de saída</th>{d.areas.map((a) => <th key={a.area} className="px-2 py-1">{a.nome}</th>)}</tr>
              </thead>
              <tbody>
                {d.areas[0].metas.map((m, i) => (
                  <tr key={m.id} className="border-t border-linha align-top">
                    <th scope="row" className="py-3 pr-2 text-left font-semibold">{m.nome}<div className="text-sm font-normal text-tinta-3">{m.alvo}</div></th>
                    {d.areas.map((a) => {
                      const v = a.metas[i], s = SITUACAO[v.situacao];
                      return (
                        <td key={a.area} className="px-2 py-3">
                          <span className={"inline-block rounded-lg px-3 py-1 " + s.cor}><b className="text-xl">{s.simbolo} {v.texto}</b><span className="block text-xs">{s.nome}</span></span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="rounded-caixa border-2 border-pedra bg-pedra-fundo/40 px-6 py-4">
          <h2 className="text-2xl">Recomendação: {d.recomendacao}</h2>
          <ul className="mt-1 text-base text-tinta-2">
            {d.areas.map((a) => <li key={a.area}><b>{a.nome}:</b> {a.recomendacao.porque.join(" · ")}</li>)}
          </ul>
        </div>
        <p className="flex items-center gap-2 text-sm text-tinta-3">
          <Origem texto="simulado · números do piloto" /> <Origem texto="premissa · metas e equilíbrios" /> Protótipo acadêmico (UFSC); não é um produto da Stone.
        </p>
      </section>
    </div>
  );
}

export default function Decisao() {
  const q = useQuery({ queryKey: ["decisao"], queryFn: () => api<Dados>("/decisao") });
  const d = q.data;
  if (q.isError) return <p className="text-erro" role="alert">{(q.error as Error).message}</p>;
  if (!d) return <p className="text-tinta-3" role="status">Montando a decisão…</p>;
  if (!d.piloto) {
    return (
      <div className="caixa p-6">
        <h1 className="text-3xl">Decisão do mês 9</h1>
        <p className="mt-2 text-tinta-2">Ainda não há piloto para decidir. Simule os 3 meses para ver as metas e a recomendação.</p>
        <BotaoPiloto />
      </div>
    );
  }
  const cheio = d as Required<Dados>;
  const qualidade = d.qualidade;
  return (
    <div className="space-y-6">
      <div className="flex justify-end print:hidden">
        <button className="botao-claro" onClick={() => window.print()}>Imprimir o quadro (1600×900)</button>
      </div>
      <Quadro d={cheio} />
      <div className="space-y-6 print:hidden">
        {qualidade && (
          <section className="caixa p-5">
            <h2 className="text-xl">{qualidade.titulo}</h2>
            <p className="text-sm text-tinta-2">Nota de qualidade (0 a 100) por versão do processo {qualidade.processo}. <Origem texto="simulado" /></p>
            <ul className="mt-3 max-w-xl space-y-2">
              {qualidade.versoes.map((v, i) => (
                <li key={v.versao} className="flex items-center gap-3 text-sm">
                  <span className="w-8 text-tinta-2">v{v.versao}</span>
                  <span className={"h-7 rounded " + (i === qualidade.versoes.length - 1 ? "bg-pedra" : "bg-tinta-3/40")} style={{ width: `${v.nota * 0.8}%` }} />
                  <b>{v.nota}</b>
                </li>
              ))}
            </ul>
          </section>
        )}
        {d.fluxo && (
          <section className="caixa p-5">
            <h2 className="mb-3 text-xl">{d.fluxo.titulo}</h2>
            <FluxoAntesDepois fluxo={d.fluxo.fluxo} />
          </section>
        )}
      </div>
    </div>
  );
}

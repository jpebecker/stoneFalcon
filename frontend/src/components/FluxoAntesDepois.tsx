// Fluxograma AS IS × TO BE: duas raias e as linhas que ligam cada passo de hoje ao bloco que o substitui.
import { useState } from "react";
import type { Fluxo, PassoAsIs } from "../api/cliente";
import { BLOCOS, num } from "./formato";

const NOME_ORIGEM: Record<PassoAsIs["origem"], string> = { declarado: "declarado", medido: "medido", hipotese: "hipótese" };

export function Origem({ texto }: { texto: string }) {
  const cor = texto.startsWith("simulado") ? "bg-alerta-fundo text-alerta"
    : texto.startsWith("medido") ? "bg-pedra-fundo text-pedra-forte"
    : texto.startsWith("estimado") ? "bg-info-fundo text-info"
    : texto.startsWith("hipótese") ? "bg-alerta-fundo text-alerta" : "bg-papel text-tinta-2";
  return <span className={"selo whitespace-normal text-left font-medium " + cor}>{texto}</span>;
}

/** A correção da linha de base, quando o medido difere do declarado. */
export function correcao(declarado: number, vale: number, origem: string) {
  if (declarado === vale) return null;
  const medido = origem === "medido" || origem === "simulado" ? origem : "com medição parcial";
  return `declarado ${num(declarado)} min → ${medido} ${num(vale)} min: ROI recalculado para ${vale < declarado ? "baixo" : "cima"}`;
}

// Cada raia divide a mesma altura em partes iguais: o centro do item i de n fica em (i + 0,5) / n, sem medir a tela.
const centro = (i: number, n: number) => ((i + 0.5) / n) * 100;
const ITEM = "flex min-h-0 flex-1 basis-0 py-1";
const CARTAO = "flex w-full min-w-0 flex-col justify-center overflow-hidden rounded-lg border px-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-pedra";

export default function FluxoAntesDepois({ fluxo }: { fluxo: Fluxo }) {
  const [foco, setFoco] = useState<string | null>(null); // "p:id" ou "b:id": realça as ligações do item
  const { passos, blocos } = fluxo;
  const ligacoes = blocos.flatMap((b, j) => b.substitui.map((pid) => ({ pid, bid: b.id, i: passos.findIndex((p) => p.id === pid), j })))
    .filter((l) => l.i >= 0);
  const altura = { height: Math.max(passos.length, blocos.length) * 4.75 + "rem" };
  const realce = (chave: string) => ({
    tabIndex: 0, onFocus: () => setFoco(chave), onBlur: () => setFoco(null),
    onMouseEnter: () => setFoco(chave), onMouseLeave: () => setFoco(null),
  });
  const economiza = fluxo.delta_min >= 0;
  const ajuste = correcao(fluxo.as_is_declarado_min, fluxo.as_is_min, fluxo.origem_as_is);
  const delta = `${num(Math.abs(fluxo.delta_min))} min por tarefa ${economiza ? "a menos" : "a mais"} · ` +
    `${Math.abs(Math.round(fluxo.delta_pct * 100))}% do tempo ${economiza ? "liberado" : "acrescentado"}`;

  return (
    <figure className="overflow-x-auto text-tinta" aria-label={`Fluxograma AS IS e TO BE: ${passos.length} passos hoje, ${blocos.length} blocos com o agente; ${delta}.`}>
      <div className="min-w-[560px]">
        <div className="grid grid-cols-[1fr_5rem_1fr] items-end pb-1">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">AS IS · hoje: {num(fluxo.as_is_min)} min <Origem texto={fluxo.origem_as_is} /></div>
          <div />
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-pedra-forte">TO BE: {num(fluxo.to_be_min)} min <Origem texto={fluxo.origem_to_be} /></div>
        </div>
        {ajuste && <p className="mb-1 text-sm font-medium text-alerta" role="status">{ajuste}</p>}
        <div className="grid grid-cols-[1fr_5rem_1fr]" style={altura}>
          <ol className="flex min-h-0 flex-col" aria-label="AS IS: passos de hoje">
            {passos.map((p) => {
              const para = ligacoes.filter((l) => l.pid === p.id).map((l) => blocos[l.j].titulo);
              const medido = p.minutos_medido ?? null;
              const origem = medido === null ? NOME_ORIGEM[p.origem] : p.origem_medida ?? NOME_ORIGEM.medido;
              const tempo = medido === null ? `${num(p.minutos)} min`
                : medido === p.minutos ? `${num(medido)} min` : `declarado ${num(p.minutos)} → ${num(medido)} min`;
              const amostra = medido === null ? "" : ` · amostra de ${p.amostras}`;
              return (
                <li key={p.id} className={ITEM}>
                  <div {...realce("p:" + p.id)} title={`${p.titulo} · ${p.quem} · ${p.sistema}${amostra}`} className={CARTAO + " border-linha bg-papel"}
                    aria-label={`${p.titulo}, ${tempo} (${origem}${amostra}), ${para.length ? "substituído por: " + para.join(", ") : "continua humano"}`}>
                    <span className="line-clamp-2 text-sm font-medium leading-tight">{p.titulo}</span>
                    <span className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-xs text-tinta-2">
                      {tempo} <Origem texto={origem} />
                      {!para.length && <span className="selo bg-papel text-tinta-2 ring-1 ring-linha">continua humano</span>}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
          <svg className="h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {ligacoes.map((l) => {
              const y1 = centro(l.i, passos.length), y2 = centro(l.j, blocos.length);
              const ativa = foco === "p:" + l.pid || foco === "b:" + l.bid;
              return <path key={l.pid + l.bid} d={`M0 ${y1} C50 ${y1} 50 ${y2} 100 ${y2}`} fill="none" vectorEffect="non-scaling-stroke"
                className="stroke-pedra" strokeWidth={ativa ? 3.5 : 1.5} opacity={foco && !ativa ? 0.25 : 1} />;
            })}
          </svg>
          <ol className="flex min-h-0 flex-col" aria-label="TO BE: blocos do processo">
            {blocos.map((b) => {
              const de = passos.filter((p) => b.substitui.includes(p.id)).map((p) => p.titulo);
              return (
                <li key={b.id} className={ITEM}>
                  <div {...realce("b:" + b.id)} title={b.titulo} className={CARTAO + " border-pedra/50 bg-pedra-fundo"}
                    aria-label={`${BLOCOS[b.tipo].nome}: ${b.titulo}, ${de.length ? "substitui: " + de.join(", ") : "novo controle"}`}>
                    <span className="line-clamp-2 text-sm font-medium leading-tight"><span aria-hidden="true">{BLOCOS[b.tipo].icone} </span>{b.titulo}</span>
                    <span className="mt-1 flex items-center gap-1.5 whitespace-nowrap text-xs text-tinta-2">
                      {BLOCOS[b.tipo].nome}
                      {!de.length && <span className="selo bg-info-fundo text-info">novo controle</span>}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
        <figcaption className="mt-3 flex flex-wrap items-center gap-2 border-t border-linha pt-3 text-sm">
          <b className={economiza ? "text-pedra-forte" : "text-alerta"}>{delta}</b>
          <Origem texto={fluxo.origem_to_be.startsWith("medido") ? "medido + hipótese" : "estimado + hipótese"} />
        </figcaption>
      </div>
    </figure>
  );
}

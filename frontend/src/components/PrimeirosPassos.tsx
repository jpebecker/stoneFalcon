// Cartão "Primeiros passos" do Início (S08): onboarding de quem usa, separado do roteiro guiado da demonstração.
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, type PrimeirosPassos as Progresso } from "../api/cliente";
import Falcao from "./falcao/Falcao";

export default function PrimeirosPassos() {
  const q = useQuery({ queryKey: ["primeiros-passos"], queryFn: () => api<Progresso>("/primeiros-passos"), refetchOnMount: "always" });
  const d = q.data;
  if (!d) return null;
  const concluida = d.feitos === d.total;
  const proximo = d.passos.find((x) => !x.feito);
  return (
    <section className="caixa p-5" aria-label="Primeiros passos">
      <div className="flex flex-wrap items-center gap-3">
        {concluida && <Falcao estado="voo" tamanho={56} />}
        <h2 className="text-lg">{concluida ? "Trilha concluída: você já sabe o caminho." : "Primeiros passos"}</h2>
        <span className="selo bg-papel text-tinta-2" role="status">{d.feitos} de {d.total}</span>
        {d.guia && <a href={d.guia} target="_blank" rel="noreferrer" className="ml-auto text-sm font-semibold text-pedra-forte underline">Saiba mais</a>}
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-linha" aria-hidden="true">
        <div className="h-full rounded-full bg-pedra" style={{ width: `${(d.feitos / d.total) * 100}%` }} />
      </div>
      {!concluida && (
        <ol className="mt-3 space-y-2 text-sm">
          {d.passos.map((x, i) => (
            <li key={x.id} className="flex flex-wrap items-center gap-3">
              <span aria-hidden="true" className={"flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold " + (x.feito ? "bg-pedra text-white" : "bg-papel text-tinta-2")}>{x.feito ? "✓" : i + 1}</span>
              <span className={"flex-1 " + (x.feito ? "text-tinta-3" : "")}>
                <b>{x.titulo}</b>{x.feito ? <span className="sr-only"> (feito)</span> : x.id === proximo?.id && <span className="block text-tinta-2">{x.ajuda}</span>}
              </span>
              {x.id === proximo?.id && <Link to={x.rota} className="botao-pedra py-1">Fazer agora</Link>}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

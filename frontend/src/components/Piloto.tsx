// Piloto simulado (S09): o selo que aparece em toda tela enquanto o cenário está ligado, e o botão do CoE que o liga.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api, type Persona, type Piloto } from "../api/cliente";

export function usePiloto() {
  return useQuery({ queryKey: ["piloto"], queryFn: () => api<{ piloto: Piloto | null }>("/demo/piloto") }).data?.piloto ?? null;
}

export function SeloPiloto({ pessoa }: { pessoa: Persona }) {
  const p = usePiloto();
  if (!p) return null;
  const veRecibo = pessoa.papeis.includes("gestor_ia") || pessoa.area === "risco";
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2 rounded-caixa border border-alerta/40 bg-alerta-fundo/60 px-4 py-2 text-sm" role="note" data-testid="selo-piloto">
      <span className="selo bg-alerta text-white">Piloto simulado</span>
      <span>3 meses de Atendimento e Risco <b>gerados</b>: os números das telas incluem dado simulado, não é medição.</span>
      {veRecibo && (
        <span className="ml-auto">Recibo da triagem:{" "}
          <Link className="font-semibold underline" to={`/execucoes/${p.recibos.v1}?aba=porque`}>v1</Link> ·{" "}
          <Link className="font-semibold underline" to={`/execucoes/${p.recibos.v2}?aba=porque`}>v2</Link>
        </span>
      )}
    </div>
  );
}

export function BotaoPiloto() {
  const qc = useQueryClient();
  const p = usePiloto();
  const simular = useMutation({ mutationFn: () => api("/demo/piloto", {}), onSuccess: () => qc.invalidateQueries() });
  return (
    <>
      <button className="botao-claro mt-3" data-alvo="acao-piloto" disabled={!!p || simular.isPending}
        onClick={() => confirm("Gerar 3 meses de piloto simulado sobre a demonstração? Para desfazer, use “Reiniciar a demo”.") && simular.mutate()}>
        {p ? "Piloto simulado ligado" : simular.isPending ? "Simulando…" : "Simular os 3 meses do piloto"}
      </button>
      {simular.isError && <p className="mt-2 text-sm text-erro" role="alert">{(simular.error as Error).message}</p>}
    </>
  );
}

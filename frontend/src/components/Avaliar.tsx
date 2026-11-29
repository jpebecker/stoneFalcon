// 👍 / 👎 do retorno: quem executou avalia; o dono revisa as execuções da amostra da semana.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, type MinhaAvaliacao } from "../api/cliente";

export default function Avaliar({ id }: { id: string }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["avaliacao", id], queryFn: () => api<MinhaAvaliacao>(`/execucoes/${id}/avaliacao`) });
  const [ruim, setRuim] = useState(false);
  const [motivo, setMotivo] = useState("");
  const enviar = useMutation({
    mutationFn: (boa: boolean) => api(`/execucoes/${id}/avaliacao`, { boa, motivo: boa ? null : motivo }),
    onSuccess: () => ["avaliacao", "saude-agentes", "amostra"].forEach((k) => qc.invalidateQueries({ queryKey: [k] })),
  });
  const a = q.data;
  if (!a || (!a.papel && !a.minha)) return null;
  if (a.minha) {
    return <p className="text-sm text-tinta-2" role="status">Sua avaliação: {a.minha.boa ? "👍 aprovada" : `👎 reprovada (${a.minha.motivo})`}.</p>;
  }
  const revisao = a.papel === "revisor";
  return (
    <div className="caixa flex flex-wrap items-center gap-2 p-4 text-sm print:hidden" role="group" aria-label="Avaliar o retorno">
      <span className="font-semibold">{revisao ? "Revisão da amostra da semana:" : "Este retorno serviu?"}</span>
      <button type="button" className="botao-claro" disabled={enviar.isPending} onClick={() => enviar.mutate(true)}>👍 {revisao ? "Aprovar" : "Sim"}</button>
      <button type="button" className="botao-claro" aria-expanded={ruim} onClick={() => setRuim(true)}>👎 {revisao ? "Reprovar" : "Não"}</button>
      {ruim && (
        <>
          <select className="campo w-auto" aria-label="Motivo" value={motivo} onChange={(e) => setMotivo(e.target.value)}>
            <option value="">Motivo…</option>
            {a.motivos.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <button type="button" className="botao-pedra" disabled={!motivo || enviar.isPending} onClick={() => enviar.mutate(false)}>Enviar</button>
        </>
      )}
      {enviar.isError && <p className="basis-full text-erro">{(enviar.error as Error).message}</p>}
    </div>
  );
}

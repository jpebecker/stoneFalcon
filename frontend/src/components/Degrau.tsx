// Escada de integração (S07): o selo do degrau, o aviso dos degraus frágeis e o atalho para pedir um sistema que falta.
import { Link } from "react-router-dom";
import type { Degrau } from "../api/cliente";

const COR: Record<string, string> = { baixo: "bg-pedra-fundo text-pedra-forte", "médio": "bg-alerta-fundo text-alerta", alto: "bg-erro-fundo text-erro" };

export default function SeloDegrau({ d }: { d: Degrau }) {
  return (
    <span className={"selo " + COR[d.risco]} title={`Risco ${d.risco} (premissa). Quem aprova: ${d.aprova}. Na Saúde: ${d.saude}.`}>
      degrau {d.n} · {d.nome}
    </span>
  );
}

export function FichaDegrau({ d }: { d: Degrau }) {
  return (
    <p className={"rounded-lg p-3 text-sm " + (d.n >= 3 ? "bg-alerta-fundo text-alerta" : "bg-papel text-tinta-2")} role="note">
      <b>Degrau {d.n} · {d.nome}: risco {d.risco}</b> (premissa). Quem aprova: {d.aprova}. Na Saúde: {d.saude}.
    </p>
  );
}

export function PedirIntegracao() {
  return (
    <p className="text-sm text-tinta-3">
      Falta um sistema no catálogo? <Link to="/plugins/criar" className="font-semibold text-pedra-forte underline">Pedir integração</Link>
    </p>
  );
}

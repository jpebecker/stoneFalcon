"""Linha de base do AS IS: o tempo declarado de cada passo e, quando houver, o medido (amostra cronometrada).

O declarado mora no catálogo dos roteiros; a medição mora no banco, então "Reiniciar a demo" a apaga. Onde há medido, ele vale
para o ROI; o total só se chama "medido" quando TODOS os passos têm medição.
shortcut: sem tela nem endpoint para registrar a amostra (quem grava é o gerador do piloto, seed/piloto.py, como "simulado");
criar quando houver medição manual.
"""
from __future__ import annotations

from sqlmodel import Field, Session, SQLModel, select

from .catalogo import ROTEIROS, Roteiro


class MedicaoPasso(SQLModel, table=True):
    __tablename__ = "medicao_passo"
    roteiro_id: str = Field(primary_key=True)
    passo_id: str = Field(primary_key=True)
    minutos_medido: float
    amostras: int
    origem: str = "medido"        # "simulado" quando quem grava é o gerador do piloto (S09)


def registrar(s: Session, roteiro_id: str, passo_id: str, minutos_medido: float, amostras: int, origem: str = "medido") -> None:
    r = ROTEIROS.get(roteiro_id)
    if r is None or passo_id not in {p["id"] for p in r.as_is["passos"]}:
        raise ValueError("Esse passo não está no AS IS do roteiro.")
    if not (0 < minutos_medido < float("inf")) or amostras < 1:
        raise ValueError("A medição precisa de um tempo maior que zero e de ao menos uma amostra.")
    s.merge(MedicaoPasso(roteiro_id=roteiro_id, passo_id=passo_id, minutos_medido=minutos_medido, amostras=amostras, origem=origem))
    s.commit()


def as_is(s: Session, r: Roteiro) -> dict:
    """O AS IS do roteiro com as medições: `minutos` é o que vale (medido onde houver), `minutos_declarado` é o do catálogo."""
    medidas = {m.passo_id: m for m in s.exec(select(MedicaoPasso).where(MedicaoPasso.roteiro_id == r.id))}
    passos = [{**p, "minutos_medido": medidas[p["id"]].minutos_medido if p["id"] in medidas else None,
               "amostras": medidas[p["id"]].amostras if p["id"] in medidas else 0,
               "origem_medida": medidas[p["id"]].origem if p["id"] in medidas else None} for p in r.as_is["passos"]]
    total, origem = r.as_is["minutos"], "hipótese"
    if medidas:
        total = round(sum(p["minutos"] if p["minutos_medido"] is None else p["minutos_medido"] for p in passos), 2)
        feitos = sum(p["minutos_medido"] is not None for p in passos)
        como = "simulado" if any(m.origem == "simulado" for m in medidas.values()) else "medido"
        origem = como if feitos == len(passos) else "hipótese + %d de %d passos %ss" % (feitos, len(passos), como)
    return {"passos": passos, "minutos": total, "minutos_declarado": r.as_is["minutos"], "origem": origem}

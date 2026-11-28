"""Qualidade dos retornos: quem executou avalia (👍/👎), o dono revisa uma amostra semanal e sai uma nota por versão.

nota = 100 × peso das avaliações positivas ÷ peso total; a revisão do dono pesa PESO_REVISAO (premissa). Execuções de teste e do
histórico de demonstração não são avaliadas. Só entram na trilha o voto e o motivo de lista fixa, nunca texto livre.
"""
from __future__ import annotations

import hashlib
from collections import Counter
from datetime import timedelta

from sqlalchemy.exc import IntegrityError
from sqlmodel import Field, Session, SQLModel, select

from ..agents import modelos as am
from ..audit import trilha
from ..core.identidade import Persona
from ..core.relogio import agora
from ..processos import modelos as pm
from ..runtime import modelos as rm
from . import metricas

MOTIVOS = ("errado", "incompleto", "tom", "demorou", "outro")
PESO_REVISAO = 2        # premissa: a revisão do dono pesa o dobro
AMOSTRA = 20            # revisões pedidas ao dono por semana, no máximo
JANELA = 20             # últimas avaliações olhadas pela regra qualidade_baixa
MINIMO = 5              # abaixo disso a versão ainda não tem base para alertar (premissa)
RUIM_ATENCAO, RUIM_CRITICO = 0.30, 0.60


class ErroAvaliacao(Exception):
    def __init__(self, msg: str, status: int = 409):
        super().__init__(msg)
        self.status = status


class Avaliacao(SQLModel, table=True):
    __tablename__ = "avaliacao"
    execucao_id: str = Field(primary_key=True)
    pessoa: str = Field(primary_key=True)          # uma avaliação por pessoa por execução
    dono_tipo: str
    dono_id: str = Field(index=True)
    versao: int | None = None
    boa: bool
    motivo: str | None = None
    revisao: bool = False                          # revisão do dono na amostra
    quando: str


def do_dono(s: Session, dono_id: str) -> list[Avaliacao]:
    return list(s.exec(select(Avaliacao).where(Avaliacao.dono_id == dono_id).order_by(Avaliacao.quando)))


def _entidade(s: Session, exe: rm.Execucao):
    """O agente ou processo da execução; None no teste de sandbox."""
    from ..runtime.motor import dono_da
    d = dono_da(exe)
    return d, s.get(pm.Processo if d.tipo == "processo" else am.Agente, d.id)


def amostra(s: Session, tipo: str, dono) -> list[rm.Execucao]:
    """O que o dono ainda tem para revisar nesta semana: concluídas dos últimos 7 dias, sorteio estável por semana."""
    hoje = agora()
    segunda = (hoje - timedelta(days=hoje.weekday())).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    minhas = [a for a in do_dono(s, dono.id) if a.pessoa == dono.dono]
    vagas = AMOSTRA - sum(1 for a in minhas if a.revisao and a.quando >= segunda)
    ja = {a.execucao_id for a in minhas}
    execs = [e for e in metricas.execucoes(s, dono.id, horas=24 * 7, tipo=tipo)
             if e.status == rm.CONCLUIDA and not e.demo and e.id not in ja]
    semana = "%d-%d" % hoje.isocalendar()[:2]
    return sorted(execs, key=lambda e: hashlib.sha256((semana + e.id).encode()).hexdigest())[:max(vagas, 0)]


def papel(s: Session, pessoa: Persona, exe: rm.Execucao) -> str | None:
    """"autor" (quem disparou), "revisor" (o dono, com a execução na amostra) ou None."""
    if exe.status == rm.AGUARDANDO or exe.demo:
        return None
    d, dono = _entidade(s, exe)
    if dono is None:
        return None
    if exe.persona == pessoa.id:
        return "autor"
    if dono.dono == pessoa.id and any(e.id == exe.id for e in amostra(s, d.tipo, dono)):
        return "revisor"
    return None


def registrar(s: Session, pessoa: Persona, exe: rm.Execucao, boa: bool, motivo: str | None = None) -> Avaliacao:
    if s.get(Avaliacao, (exe.id, pessoa.id)) is not None:
        raise ErroAvaliacao("Você já avaliou esta execução.")
    como = papel(s, pessoa, exe)
    if como is None:
        raise ErroAvaliacao("Só quem executou (ou o dono, na amostra da semana) avalia esta execução.", 403)
    if not boa and motivo not in MOTIVOS:
        raise ErroAvaliacao("Escolha o motivo: %s." % ", ".join(MOTIVOS), 422)
    d, _ = _entidade(s, exe)
    a = Avaliacao(execucao_id=exe.id, pessoa=pessoa.id, dono_tipo=d.tipo, dono_id=d.id, versao=exe.versao, boa=boa,
                  motivo=None if boa else motivo, revisao=como == "revisor", quando=agora().isoformat())
    s.add(a)
    try:
        s.commit()
    except IntegrityError:   # dois cliques ao mesmo tempo
        s.rollback()
        raise ErroAvaliacao("Você já avaliou esta execução.") from None
    trilha.registrar(s, "execucao_revisada" if a.revisao else "execucao_avaliada", pessoa.id, d.id, {
        "execucao": a.execucao_id, "versao": a.versao, "boa": a.boa, "motivo": a.motivo}, dono_tipo=d.tipo)
    s.refresh(a)
    return a


# ---------- a nota ----------
def _item(versao: int | None, avs: list[Avaliacao]) -> dict:
    peso = lambda a: PESO_REVISAO if a.revisao else 1   # noqa: E731
    ruins = Counter(a.motivo for a in avs if not a.boa)
    return {"versao": versao, "nota": round(100 * sum(peso(a) for a in avs if a.boa) / sum(peso(a) for a in avs)),
            "avaliacoes": len(avs), "negativas": sum(ruins.values()),
            "motivo_comum": ruins.most_common(1)[0][0] if ruins else None}


def frase(i: dict) -> str:
    base = "qualidade %d/100: %d de %d avaliações negativas" % (i["nota"], i["negativas"], i["avaliacoes"])
    return base + (", motivo mais comum: %s" % i["motivo_comum"] if i["motivo_comum"] else "")


def resumo(s: Session, dono) -> dict:
    """A nota da versão publicada (a que entra na Saúde) e a de cada versão avaliada."""
    por: dict[int, list[Avaliacao]] = {}
    for a in do_dono(s, dono.id):
        if a.versao is not None:
            por.setdefault(a.versao, []).append(a)
    versoes = [_item(v, por[v]) for v in sorted(por)]
    atual = next((i for i in versoes if i["versao"] == dono.versao_publicada), None)
    return {"atual": atual, "por_versao": versoes, "frase": frase(atual) if atual else None}


def condicao(s: Session, dono) -> dict | None:
    """qualidade_baixa: olha a versão mais nova que já tem base. Uma versão recém-publicada não apaga o alerta sozinha."""
    avs = [a for a in do_dono(s, dono.id) if a.versao is not None and a.versao <= (dono.versao_publicada or 0)]
    for versao in sorted({a.versao for a in avs}, reverse=True):
        janela = [a for a in avs if a.versao == versao][-JANELA:]
        if len(janela) < MINIMO:
            continue
        i = _item(versao, janela)
        taxa = i["negativas"] / i["avaliacoes"]
        if taxa < RUIM_ATENCAO:
            return None
        return {"regra": "qualidade_baixa", "severidade": "critico" if taxa >= RUIM_CRITICO else "atencao", "conector": None,
                "titulo": "%s está com a qualidade baixa" % dono.nome,
                "detalhe": "%d de %d avaliações negativas na versão %d (%.0f%%). Motivo mais comum: %s."
                           % (i["negativas"], i["avaliacoes"], versao, taxa * 100, i["motivo_comum"])}
    return None

"""O tipo PROCESSO do ciclo de vida: como se avalia, se compara e se executa o blueprint de um processo."""
from __future__ import annotations

from sqlmodel import Session

from ..agents import ciclo as ciclo_agentes
from ..agents import modelos as am
from ..agents.blueprint import Blueprint
from ..agents.ciclo import Ciclo, ErroCiclo
from ..agents.dono import PROCESSO, TipoDono, registrar_tipo
from ..agents.governanca import avaliar_risco, ferramentas_sem_permissao
from ..core.identidade import Persona
from ..plugins import degraus
from . import modelos as pm
from .blueprint import ProcessoBlueprint
from .compilar import compilar
from .diff import comparar, ferramentas_novas
from .validacao import problemas_por_bloco


def _normalizar(s: Session, p: Persona, bp: ProcessoBlueprint) -> ProcessoBlueprint:
    bp = bp.model_copy(update={"area": p.area})
    compilar(s, bp, p, "ultima")   # agente que não existe ou de formato antigo: erro em português, já ao salvar
    for b in bp.blocos:
        if b.tipo == "agente":
            a = s.get(am.Agente, b.agente_id)
            if a is not None and not ciclo_agentes.pode_executar(p, a):
                raise ErroCiclo("A sua área não tem acesso ao agente “%s” (bloco “%s”)." % (a.nome, b.titulo), 422)
    return bp


def _antes_de_publicar(s: Session, bp: ProcessoBlueprint) -> None:
    """Um processo só vai ao ar com todos os blocos configurados e com os agentes que ele usa já publicados."""
    problemas = problemas_por_bloco(s, None, bp.model_dump())
    if problemas:
        bid, lista = next(iter(problemas.items()))
        raise ErroCiclo("O bloco “%s” não está pronto: %s" % (bp.bloco(bid).titulo, " ".join(lista)), 422)
    for b in bp.blocos:
        if b.tipo != "agente":
            continue
        a = s.get(am.Agente, b.agente_id)
        if a is None:
            raise ErroCiclo("O bloco “%s” usa um agente que não existe mais." % b.titulo, 422)
        if a.versao_publicada is None or a.estado == am.DEPRECIADO:
            raise ErroCiclo("Publique o agente “%s” antes de publicar o processo (bloco “%s”)." % (a.nome, b.titulo), 422)
    _exigir_aprovacao(compilar(s, bp, None, "ultima"))


def _exigir_aprovacao(bp: Blueprint) -> None:
    soltos = degraus.sem_aprovacao(bp)
    if soltos:
        raise ErroCiclo("O bloco “%s” depende de um pedido humano (degrau 4) num processo de risco alto: ponha um bloco de "
                        "aprovação humana antes dele." % soltos[0], 422)


def _executavel(s: Session, p: Persona, dono, bruto: dict) -> Blueprint:
    bp = compilar(s, ProcessoBlueprint.model_validate(bruto), p, "publicada")
    _exigir_aprovacao(bp)
    return bp


TIPO_PROCESSO = registrar_tipo(TipoDono(
    nome=PROCESSO, entidade=pm.Processo, versao_cls=pm.VersaoProcesso, fk="processo_id", modelo=ProcessoBlueprint,
    slug_padrao="processo",
    risco=lambda s, bp: avaliar_risco(compilar(s, bp, None, "ultima")),
    sem_permissao=lambda s, p, bp: ferramentas_sem_permissao(p, compilar(s, bp, None, "ultima")),
    comparar=comparar, ferramentas_novas=ferramentas_novas, executavel=_executavel,
    normalizar=_normalizar, extras_criacao=lambda bp: {"roteiro_id": bp.roteiro_id},
    antes_de_publicar=_antes_de_publicar,
))

ciclo = Ciclo(TIPO_PROCESSO)

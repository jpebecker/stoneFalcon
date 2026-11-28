"""Execuções de agentes: rodar (sandbox), acompanhar e decidir pendências humanas.

Na F4 a execução passa a ser pelo id do agente publicado; aqui o blueprint vem no pedido,
como no "Testar" do Estúdio.
"""
import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlmodel import Session, select

from .. import guardrails
from ..agents.blueprint import Blueprint
from ..core.db import sessao
from ..core.identidade import CRIADOR, Persona, exigir, usuario_atual
from ..rotinas import marcar as marcar_rotina
from ..agents import modelos as am
from ..observability import avaliar_seguro, qualidade
from ..processos import modelos as pm
from ..runtime import modelos as m
from ..runtime import visibilidade
from ..runtime import motor, recibo

rotas = APIRouter(prefix="/api/v1", tags=["execucoes"])


def _publico(exe: m.Execucao, mapa: dict | None = None) -> dict:
    d = exe.model_dump()
    d["custo_brl"] = round(exe.custo_usd * motor.precos.usd_para_brl(1.0), 4)
    if mapa:   # só na resposta a quem disparou: dados reais restaurados
        d["resultado_tela"] = guardrails.restaurar(exe.resultado or "", mapa)
        d["passos_tela"] = json.loads(guardrails.restaurar(json.dumps(exe.passos, ensure_ascii=False), mapa))
    return d


def _pode_ver(s: Session, p: Persona, exe: m.Execucao) -> None:
    if not visibilidade.pode_ver(s, p, exe):
        raise HTTPException(status_code=403, detail="Você não tem acesso a esta execução.")


class PedidoExecucao(BaseModel):
    blueprint: Blueprint | None = None
    entrada: dict[str, Any] = Field(default_factory=dict)


@rotas.post("/execucoes")
def executar(pedido: PedidoExecucao, pessoa: Persona = Depends(usuario_atual), s: Session = Depends(sessao)):
    """Sandbox de rascunhos (como o "Testar" do Estúdio): só para criadores, sempre na área de quem
    chama e marcado como teste. Agentes publicados rodam por /agentes/{id}/executar, com governança."""
    exigir(pessoa, CRIADOR)
    bp = pedido.blueprint
    if bp is None:
        raise HTTPException(status_code=422, detail="Envie o blueprint do agente a testar.")
    bp = bp.model_copy(update={"area": pessoa.area})
    faltando = [c for c in bp.ids_campos() if pedido.entrada.get(c) in (None, "")]
    if faltando:
        raise HTTPException(status_code=422, detail="Preencha: %s." % ", ".join(faltando))
    exe, mapa = motor.executar(s, pessoa, bp, pedido.entrada, agente_id="sandbox")
    return _publico(exe, mapa)


@rotas.get("/execucoes")
def listar(pendentes: bool = False, limite: int = 50, pessoa: Persona = Depends(usuario_atual),
           s: Session = Depends(sessao)):
    q = select(m.Execucao)
    condicao = visibilidade.filtro(s, pessoa)
    if condicao is not None:
        q = q.where(condicao)
    if pendentes:
        q = q.where(m.Execucao.status == m.AGUARDANDO)
    itens = s.exec(q.order_by(m.Execucao.inicio.desc()).limit(min(max(limite, 1), 500))).all()
    return marcar_rotina(s, [_publico(e) for e in itens])


@rotas.get("/execucoes/{execucao_id}")
def detalhe(execucao_id: str, pessoa: Persona = Depends(usuario_atual), s: Session = Depends(sessao)):
    exe = s.get(m.Execucao, execucao_id)
    if exe is None:
        raise HTTPException(status_code=404, detail="Execução não encontrada.")
    _pode_ver(s, pessoa, exe)
    return marcar_rotina(s, [_publico(exe)])[0]


@rotas.get("/execucoes/{execucao_id}/recibo")
def ver_recibo(execucao_id: str, pessoa: Persona = Depends(usuario_atual), s: Session = Depends(sessao)):
    """Em que a execução se baseou, só com marcadores. Quem vê é quem vê a execução."""
    exe = s.get(m.Execucao, execucao_id)
    if exe is None:
        raise HTTPException(status_code=404, detail="Execução não encontrada.")
    _pode_ver(s, pessoa, exe)
    return recibo.montar(s, exe)


def _avaliacao(s: Session, pessoa: Persona, exe: m.Execucao) -> dict:
    minha = s.get(qualidade.Avaliacao, (exe.id, pessoa.id))
    return {"minha": minha.model_dump() if minha else None, "motivos": list(qualidade.MOTIVOS),
            "papel": None if minha else qualidade.papel(s, pessoa, exe)}


def _execucao_visivel(s: Session, pessoa: Persona, execucao_id: str) -> m.Execucao:
    exe = s.get(m.Execucao, execucao_id)
    if exe is None:
        raise HTTPException(status_code=404, detail="Execução não encontrada.")
    _pode_ver(s, pessoa, exe)
    return exe


@rotas.get("/execucoes/{execucao_id}/avaliacao")
def ver_avaliacao(execucao_id: str, pessoa: Persona = Depends(usuario_atual), s: Session = Depends(sessao)):
    return _avaliacao(s, pessoa, _execucao_visivel(s, pessoa, execucao_id))


class PedidoAvaliacao(BaseModel):
    boa: bool
    motivo: str | None = Field(default=None, max_length=20)


@rotas.post("/execucoes/{execucao_id}/avaliacao")
def avaliar_retorno(execucao_id: str, pedido: PedidoAvaliacao, pessoa: Persona = Depends(usuario_atual),
                    s: Session = Depends(sessao)):
    exe = _execucao_visivel(s, pessoa, execucao_id)
    try:
        qualidade.registrar(s, pessoa, exe, pedido.boa, pedido.motivo)
    except qualidade.ErroAvaliacao as e:
        raise HTTPException(status_code=e.status, detail=str(e))
    avaliar_seguro(s)
    s.refresh(exe)
    return _avaliacao(s, pessoa, exe)


@rotas.get("/qualidade/amostra")
def minha_amostra(pessoa: Persona = Depends(usuario_atual), s: Session = Depends(sessao)):
    """As execuções que o dono ainda tem para revisar nesta semana, por agente e processo dele."""
    saida = []
    for tipo, tabela in (("processo", pm.Processo), ("agente", am.Agente)):
        for d in s.exec(select(tabela).where(tabela.dono == pessoa.id).where(tabela.estado != am.DEPRECIADO)):
            itens = [{"id": e.id, "inicio": e.inicio, "persona": e.persona, "versao": e.versao}
                     for e in qualidade.amostra(s, tipo, d) if visibilidade.pode_ver(s, pessoa, e)]
            if itens:
                saida.append({"tipo": tipo, "id": d.id, "nome": d.nome, "itens": itens})
    return saida


class PedidoDecisao(BaseModel):
    aprovar: bool


@rotas.post("/execucoes/{execucao_id}/decisao")
def decidir(execucao_id: str, pedido: PedidoDecisao, pessoa: Persona = Depends(usuario_atual),
            s: Session = Depends(sessao)):
    try:
        exe = motor.retomar(s, execucao_id, pessoa, pedido.aprovar)
    except motor.ErroRetomada as e:
        raise HTTPException(status_code=409, detail=str(e))
    avaliar_seguro(s)
    s.refresh(exe)
    return _publico(exe)

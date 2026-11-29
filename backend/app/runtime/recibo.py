"""Recibo de decisão: em que o agente se baseou numa execução.

Nada é guardado à parte: o recibo é montado do registro da execução e das aprovações que já estão na trilha. Só o hash dele vai
para o evento de conclusão, então mudar o registro depois faz `trilha.verificar` acusar. Texto livre passa de novo pelos
guardrails: o recibo só leva marcadores.
"""
from __future__ import annotations

import hashlib
import json
import re
from typing import Any

from sqlmodel import Session, select

from .. import guardrails
from ..agents.blueprint import Blueprint, Passo
from ..audit import trilha
from . import modelos as m
from . import motor

APROVACOES = ("aprovacao_concedida", "aprovacao_recusada")
FORMATO = 1   # mudar o que entra no corpo exige um formato novo, senão os hashes já gravados deixam de conferir
_MARCADOR = re.compile(r"\[[A-Z]+_\d+\]")


def _limpo(v: Any) -> Any:
    if isinstance(v, str):
        return guardrails.mascarar(v)[0]
    if isinstance(v, dict):
        return {k: _limpo(x) for k, x in v.items()}
    if isinstance(v, list):
        return [_limpo(x) for x in v]
    return v


def _hash(dado: Any) -> str:
    bruto = json.dumps(dado, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return hashlib.sha256(bruto.encode("utf-8")).hexdigest()


def _condicao(exe: m.Execucao, passo: Passo, registro: dict) -> dict | None:
    if passo.tipo != "condicao" or registro.get("status") != "concluido":
        return None
    saidas = {pid: r.get("saida") for pid, r in exe.passos.items() if r.get("status") == "concluido"}
    regra = passo.regra or {}
    return {"fonte": regra.get("fonte"), "operador": regra.get("operador"), "esperado": _limpo(regra.get("valor", "")),
            "visto": _limpo(motor._resolver("{{%s}}" % regra["fonte"], exe.entrada, saidas)),
            "resultado": (registro.get("saida") or {}).get("resultado")}


def corpo(exe: m.Execucao, aprovacoes: list[trilha.EventoAuditoria]) -> dict:
    """`aprovacoes`: eventos de aprovação desta execução, na ordem da trilha."""
    bp = Blueprint.model_validate(exe.blueprint)
    dono = motor.dono_da(exe)   # vale também para linhas sem dono gravado (bancos antigos)
    passos = []
    for p in bp.passos:
        r = exe.passos.get(p.id)
        if r is None:   # a execução parou antes deste passo
            continue
        ferramentas = [{"conector": f["conector"], "ok": f["ok"], "erro": _limpo(f.get("erro")), "permissao": f.get("permissao"),
                        "marcadores": sum(x.get("quantidade", 0) for x in f.get("mascarados") or []),
                        "suspeitas": len(f.get("suspeitas") or [])} for f in r.get("ferramentas") or []]
        passos.append({
            "numero": len(passos) + 1, "id": p.id, "titulo": p.titulo, "tipo": p.tipo, "status": r["status"],
            "motivo": _limpo(r.get("motivo")), "agente": r.get("agente"), "modelo": r.get("modelo"),
            "motivos_modelo": r.get("motivos_modelo") or [], "balanceador": r.get("balanceador"),
            "ferramentas": ferramentas, "condicao": _condicao(exe, p, r),
            "aprovacoes": [{"quem": e.ator, "quando": e.quando,
                            "decisao": "aprovado" if e.tipo == "aprovacao_concedida" else "recusado"}
                           for e in aprovacoes if (e.dados.get("pendencia") or {}).get("passo") == p.id],
            "marcadores": sum(f["marcadores"] for f in ferramentas), "dados_removidos": r.get("dados_removidos") or 0,
            "saida": _limpo(r.get("saida"))})
    return {"formato": FORMATO, "execucao": exe.id, "inicio": exe.inicio, "fim": exe.fim, "status": exe.status,
            "motivo": _limpo(exe.motivo), "simulado": exe.simulado, "disparada_por": exe.persona,
            "dono": {"tipo": dono.tipo, "id": dono.id, "nome": exe.agente_nome, "versao": exe.versao},
            "hash_blueprint": _hash(exe.blueprint), "entrada": exe.entrada,
            "marcadores_na_entrada": len(set(_MARCADOR.findall(json.dumps(exe.entrada, ensure_ascii=False)))),
            "passos": passos, "resultado": _limpo(exe.resultado)}


def calcular(exe: m.Execucao, aprovacoes: list[trilha.EventoAuditoria]) -> str:
    return _hash(corpo(exe, aprovacoes))


def eventos_da(s: Session, execucao_id: str) -> list[trilha.EventoAuditoria]:
    """As aprovações e as conclusões desta execução, na ordem da trilha."""
    tipos = APROVACOES + tuple(motor._EVENTO.values())
    q = select(trilha.EventoAuditoria).where(trilha.EventoAuditoria.tipo.in_(tipos)).order_by(trilha.EventoAuditoria.seq)
    return [e for e in s.exec(q) if e.dados.get("execucao") == execucao_id]


def montar(s: Session, exe: m.Execucao) -> dict:
    """O recibo com o próprio hash e o que a trilha guardou (None: execução em aberto, antiga ou do histórico de demonstração)."""
    eventos = eventos_da(s, exe.id)
    c = corpo(exe, [e for e in eventos if e.tipo in APROVACOES])
    na_trilha = next((e.dados["recibo_hash"] for e in reversed(eventos) if e.dados.get("recibo_hash")), None)
    h = _hash(c)
    return {**c, "hash": h, "hash_na_trilha": na_trilha, "integro": None if na_trilha is None else na_trilha == h}

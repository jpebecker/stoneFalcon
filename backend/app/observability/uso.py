"""Uso e adoção (S06): quem usa, quanto usa e quanto custa, por pessoa e por área.

Usuário ativo = disparou ao menos uma execução na semana. Teste de sandbox e rotina que rodou sozinha não contam
(ninguém usou nada). Adoção = ativos ÷ elegíveis do cadastro. Semanas são janelas de 7 dias que terminam agora.
Quem vê o quê: o CoE vê a empresa; quem cria vê a própria área; os demais, só o próprio uso.
"""
from __future__ import annotations

from datetime import timedelta
from math import ceil

from sqlmodel import Session, select

from ..agents import modelos as am
from ..agents.blueprint import Blueprint
from ..audit.trilha import EventoAuditoria
from ..core.identidade import CRIADOR, GESTOR_IA, PERSONAS, Persona, areas_da_demo, nome_da_area
from ..core.relogio import agora
from ..llm import precos
from ..processos import modelos as pm
from ..processos.conversao import eh_trabalhador
from ..rotinas.modelos import RotinaExecucao
from ..runtime import modelos as rm
from ..runtime import visibilidade
from ..tools.dados_ficticios import ELEGIVEIS
from . import metricas, onboarding

META_ADOCAO = 0.25        # premissa: meta de saída nº 1 do piloto
EQUILIBRIO_ADOCAO = 0.15  # premissa: abaixo disto o investimento não se paga
MAX_SEMANAS = 13
TOP = 5
EVENTOS_CRIACAO = ("agente_criado", "agente_modificado", "processo_criado", "processo_modificado")


def _area_da_pessoa(e: rm.Execucao) -> str:
    return PERSONAS[e.persona].area if e.persona in PERSONAS else e.area


def semanas(execs: list[rm.Execucao], agendadas: set[str], area: str, elegiveis: int, n: int, ate=None) -> list[dict]:
    """Ativos e adoção da área em cada uma das últimas `n` semanas, da mais antiga para a atual."""
    ate = ate or agora()
    saida = []
    for i in range(n - 1, -1, -1):
        fim, comeco = ate - timedelta(days=7 * i), ate - timedelta(days=7 * (i + 1))
        de, a = comeco.isoformat(), fim.isoformat()
        ativos = {e.persona for e in execs if de < e.inicio <= a
                  and e.id not in agendadas and _area_da_pessoa(e) == area}
        saida.append({"fim": fim.date().isoformat(), "ativos": len(ativos),
                      "adocao": round(len(ativos) / elegiveis, 4) if elegiveis else None})
    return saida


def _donos(s: Session) -> dict:
    return {x.id: x for tabela in (am.Agente, pm.Processo) for x in s.exec(select(tabela))}


def execucoes(s: Session, horas: float) -> list[rm.Execucao]:
    """As execuções que podem contar como uso: de um agente ou processo que existe (o teste de sandbox não tem dono)."""
    donos = _donos(s)
    return [e for e in metricas.execucoes(s, horas=horas) if (e.dono_id or e.agente_id) in donos]


def agendadas(s: Session) -> set[str]:
    """As execuções que uma rotina disparou sozinha: custam, mas ninguém usou nada."""
    return set(s.exec(select(RotinaExecucao.execucao_id).where(RotinaExecucao.origem == "agenda")))


def _tem_cota(s: Session, d) -> bool:
    """Orçamento que de fato corta: processos e agentes publicados que rodam sozinhos (o do trabalhador não é consumido)."""
    if d.estado != am.PUBLICADO:
        return False
    if isinstance(d, pm.Processo):
        return True
    v = s.get(am.VersaoAgente, "%s-v%d" % (d.id, d.versao_publicada))
    return not eh_trabalhador(Blueprint.model_validate(v.blueprint))


def _nome(pessoa: str) -> str:
    if pessoa in PERSONAS:
        return PERSONAS[pessoa].nome
    return "Pessoa fictícia %s (piloto)" % pessoa.rsplit("-", 1)[-1] if pessoa.startswith("piloto-") else pessoa


def _custo(execs) -> float:
    return round(precos.usd_para_brl(sum(e.custo_usd for e in execs)), 4)


def resumo(s: Session, p: Persona, dias: int = 30) -> dict:
    from ..finance.resumo import gasto_no_mes
    escopo = "empresa" if p.tem(GESTOR_IA) else "area" if p.tem(CRIADOR) else "proprio"
    donos = _donos(s)
    n = min(MAX_SEMANAS, ceil(dias / 7))
    todas = [e for e in execucoes(s, 24 * max(dias, 7 * n)) if visibilidade.pode_ver(s, p, e)]
    corte = (agora() - timedelta(days=dias)).isoformat()
    execs = [e for e in todas if e.inicio >= corte]
    rotinas = agendadas(s)

    areas = []
    ids = list(areas_da_demo()) if escopo == "empresa" else [p.area] if escopo == "area" else []
    for area in ids:
        serie = semanas(todas, rotinas, area, ELEGIVEIS.get(area, 0), n)
        da_area = [e for e in execs if e.area == area]
        cotas = [d for d in donos.values() if d.area == area and _tem_cota(s, d)]
        areas.append({"area": area, "nome": nome_da_area(area), "elegiveis": ELEGIVEIS.get(area, 0), "semanas": serie,
                      "ativos": serie[-1]["ativos"], "adocao": serie[-1]["adocao"],
                      "execucoes": len(da_area), "custo_brl": _custo(da_area),
                      "cota_brl": round(sum(d.orcamento_mensal_brl for d in cotas), 2),
                      "gasto_mes_brl": round(sum(gasto_no_mes(s, d.id, "processo" if isinstance(d, pm.Processo) else "agente")
                                                 for d in cotas), 2)})

    def minha(e):
        return escopo == "empresa" or e.persona == p.id or (escopo == "area" and _area_da_pessoa(e) == p.area)

    usos = [e for e in execs if minha(e)]
    por_pessoa: dict[str, list] = {}
    por_dono: dict[str, list] = {}
    for e in usos:
        por_pessoa.setdefault(e.persona, []).append(e)
        por_dono.setdefault(e.dono_id or e.agente_id, []).append(e)
    pessoas = [{"id": i, "nome": _nome(i), "area": nome_da_area(_area_da_pessoa(es[0])),
                "execucoes": len(es), "custo_brl": _custo(es)} for i, es in por_pessoa.items()]
    top = [{"id": i, "tipo": "processo" if isinstance(donos[i], pm.Processo) else "agente", "nome": donos[i].nome,
            "area": nome_da_area(donos[i].area), "execucoes": len(es), "custo_brl": _custo(es)} for i, es in por_dono.items()]

    atores = set(s.exec(select(EventoAuditoria.ator).where(EventoAuditoria.tipo.in_(EVENTOS_CRIACAO))
                        .where(EventoAuditoria.quando >= corte)))
    criadores = sorted(x.nome for i, x in PERSONAS.items()
                       if i in atores and (escopo == "empresa" or (escopo == "area" and x.area == p.area) or i == p.id))
    tempos = onboarding.minutos_ate_publicar(s)
    primeiro = [{"id": i, "nome": x.nome, "minutos": tempos[i]} for i, x in PERSONAS.items()
                if i in tempos and (escopo == "empresa" or (escopo == "area" and x.area == p.area) or i == p.id)]
    return {"dias": dias, "primeiro_publicado": primeiro, "escopo": escopo, "tem_demo": any(e.demo for e in todas),
            "meta": META_ADOCAO, "equilibrio": EQUILIBRIO_ADOCAO, "areas": areas, "criadores": criadores,
            "pessoas": sorted(pessoas, key=lambda x: -x["execucoes"]),
            "top": sorted(top, key=lambda x: -x["execucoes"])[:TOP]}

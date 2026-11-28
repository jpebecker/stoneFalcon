"""Primeiros passos (S08): o progresso de cada pessoa, lido do que a trilha registrou depois do estado inicial.

Não há botão de "feito" nem tabela de progresso: o que está no banco é a trilha, e "Reiniciar a demo" a zera.
Os eventos criados pelo próprio seed ficam abaixo da base gravada no selo (seed/selo.py) e não contam.
"""
from __future__ import annotations

from datetime import datetime
from pathlib import Path

from sqlmodel import Session, select

from ..agents import modelos as am
from ..audit import trilha
from ..core.identidade import CRIADOR, Persona
from ..processos import modelos as pm
from ..runtime import modelos as rm
from ..seed import selo

GUIAS = Path(__file__).resolve().parents[3] / "docs"
GUIA_CRIADOR = "GUIA-CRIADOR"          # escrito no D03; o link só aparece quando o arquivo existir
NOMES_GUIAS = (GUIA_CRIADOR, "TREINAMENTO", "INTEGRACAO")
CUSTO_VISTO = "execucao_custo_visto"
PUBLICOU = ("agente_publicado", "processo_publicado")
COMECOU = ("estudio_sugestao", "agente_criado", "processo_criado")

# id, título, o que fazer, rota, só para quem cria
PASSOS = (
    ("modelo", "Escolher um modelo da galeria", "No Estúdio, clique num dos exemplos prontos.", "/estudio", True),
    ("sandbox", "Testar no sandbox", "Preencha a entrada e rode o teste antes de publicar.", "/estudio", True),
    ("publicar", "Publicar", "Publique o que você montou (risco alto passa antes pela Segurança).", "/estudio", True),
    ("custo", "Ver o custo da execução", "Rode o que está publicado e abra a execução: o custo aparece no topo.", "/agentes", False),
    ("avaliar", "Avaliar o retorno", "Na mesma execução, responda se o retorno serviu.", "/execucoes", False),
)


def _eventos(s: Session, tipos: tuple[str, ...]) -> list[trilha.EventoAuditoria]:
    q = (select(trilha.EventoAuditoria).where(trilha.EventoAuditoria.seq > selo.base(s))
         .where(trilha.EventoAuditoria.tipo.in_(tipos)).order_by(trilha.EventoAuditoria.seq))
    sim = selo.piloto(s)   # o que o gerador do piloto fez em nome das personas não é ação delas
    return [e for e in s.exec(q) if not (sim and sim["de"] < e.seq <= sim["ate"])]


def publicacoes(s: Session) -> dict[str, trilha.EventoAuditoria]:
    """A primeira publicação de cada pessoa: conta para o dono (quem aprova a revisão não é quem publicou)."""
    donos = {x.id: x.dono for tabela in (am.Agente, pm.Processo) for x in s.exec(select(tabela))}
    saida: dict[str, trilha.EventoAuditoria] = {}
    for e in _eventos(s, PUBLICOU):
        if e.agente_id in donos:
            saida.setdefault(donos[e.agente_id], e)
    return saida


def minutos_ate_publicar(s: Session) -> dict[str, float]:
    """Por pessoa: do primeiro passo dela no Estúdio até a primeira publicação."""
    inicio: dict[str, str] = {}
    for e in _eventos(s, COMECOU):
        inicio.setdefault(e.ator, e.quando)
    return {pessoa: round((datetime.fromisoformat(e.quando) - datetime.fromisoformat(inicio[pessoa])).total_seconds() / 60, 1)
            for pessoa, e in publicacoes(s).items() if pessoa in inicio}


def progresso(s: Session, p: Persona) -> dict:
    meus = [e for e in _eventos(s, ("estudio_sugestao", "execucao_iniciada", CUSTO_VISTO, "execucao_avaliada",
                                    "execucao_revisada")) if e.ator == p.id]
    feitos = {
        "modelo": any(e.tipo == "estudio_sugestao" and e.dados.get("modelo") for e in meus),
        "sandbox": any(e.tipo == "execucao_iniciada" and e.agente_id == "sandbox" for e in meus),
        "publicar": p.id in publicacoes(s),
        "custo": any(e.tipo == CUSTO_VISTO for e in meus),
        "avaliar": any(e.tipo in ("execucao_avaliada", "execucao_revisada") for e in meus),
    }
    guia = "/api/v1/guias/" + GUIA_CRIADOR if (GUIAS / (GUIA_CRIADOR + ".md")).is_file() else None
    passos = [{"id": i, "titulo": t, "ajuda": a, "rota": r, "feito": feitos[i]}
              for i, t, a, r, de_criador in PASSOS if p.tem(CRIADOR) or not de_criador]
    return {"passos": passos, "feitos": sum(x["feito"] for x in passos), "total": len(passos), "guia": guia}


def ver_custo(s: Session, p: Persona, execucao_id: str) -> bool:
    """A pessoa abriu o custo de uma execução dela, publicada de verdade. Registra uma vez só."""
    exe = s.get(rm.Execucao, execucao_id)
    if exe is None or exe.persona != p.id or exe.demo or (exe.dono_id or exe.agente_id) == "sandbox":
        return False
    if any(e.ator == p.id for e in _eventos(s, (CUSTO_VISTO,))):
        return False
    trilha.registrar(s, CUSTO_VISTO, p.id, exe.dono_id or exe.agente_id, {"execucao": exe.id}, dono_tipo=exe.dono_tipo)
    return True

"""Escada de integração (S07): do caminho mais governado ao mais frágil.

Risco, quem aprova e o efeito na Saúde são premissas do protótipo. O degrau 5 (RPA) é só documentado: nada nasce nele.
"""
from __future__ import annotations

import re

from ..core.identidade import Classificacao
from ..tools.catalogo import CATALOGO

DEGRAUS = {
    1: {"nome": "API oficial", "risco": "baixo", "aprova": "criador da área ou Engenharia; dado sensível passa pela Segurança",
        "saude": "erro e latência medidos por conector"},
    2: {"nome": "n8n", "risco": "médio", "aprova": "Engenharia de Plataforma",
        "saude": "a falha do fluxo conta como falha do conector; o que acontece dentro do fluxo não aparece"},
    3: {"nome": "arquivo/planilha", "risco": "médio", "aprova": "dono do dado na área",
        "saude": "só a falha de leitura aparece; dado desatualizado não gera alerta"},
    4: {"nome": "pedido humano", "risco": "alto", "aprova": "analista de IA e dono do processo",
        "saude": "depende de uma pessoa: fila e demora não são medidas como latência de sistema"},
    5: {"nome": "RPA (fora do protótipo)", "risco": "alto", "aprova": "não disponível",
        "saude": "quebra quando a tela do sistema muda"},
}
FRAGEIS = (3, 4)          # pedem aviso de risco e confirmação do dono para dado confidencial
DISPONIVEIS = (1, 2, 3, 4)


def ficha(n: int) -> dict:
    return {"n": n, **DEGRAUS[n]}


def da_ferramenta(fid: str) -> int:
    """Ferramenta da própria plataforma é API (degrau 1); de plugin, o degrau do plugin."""
    from .catalogo import PLUGINS
    esp = CATALOGO.get(fid)
    p = PLUGINS.get(esp.plugin) if esp and esp.plugin else None
    return p.degrau if p else 1


def sugerir(*textos: str) -> int:
    """O degrau sugerido para um sistema que não está no catálogo, pelo que a descrição diz oferecer."""
    t = " ".join(textos).lower()
    for n, padrao in ((1, r"\bapi\b"), (2, r"\bn8n\b|webhook"), (3, r"planilha|\bcsv\b|\bxlsx\b|excel|arquivo")):
        if re.search(padrao, t):
            return n
    return 4


def exige_confirmacao(degrau: int, classificacao: int) -> bool:
    return degrau in FRAGEIS and classificacao >= Classificacao.CONFIDENCIAL


def sem_aprovacao(bp) -> list[str]:
    """Passos de um fluxo de risco alto que usam o degrau 4 sem uma aprovação humana antes (títulos)."""
    from ..agents.governanca import ALTO, avaliar_risco
    passos = {p.id: p for p in bp.passos}
    frageis = [p for p in bp.passos
               if any(da_ferramenta(f) == 4 for f in ([p.ferramenta] if p.ferramenta else []) + list(p.ferramentas))]
    if not frageis or avaliar_risco(bp).nivel != ALTO:
        return []

    def aprovado(p) -> bool:
        pilha, vistos = list(p.depende_de), set()
        while pilha:
            d = pilha.pop()
            if d in vistos or d not in passos:
                continue
            vistos.add(d)
            a = passos[d]
            if a.tipo == "aprovacao" and a.ramo in (None, p.ramo):   # aprovação num ramo que pode não rodar não vale
                return True
            pilha.extend(a.depende_de)
        return False

    return [p.titulo for p in frageis if not aprovado(p)]

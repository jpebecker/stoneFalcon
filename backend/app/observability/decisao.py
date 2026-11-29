"""Tela de decisão do mês 9 (S10): as 4 metas de saída por área do piloto, a recomendação por regra e o que as sustenta.

As metas são as do slide do pedido (entregaveis/gerador/gerar_apresentacao.js): adoção semanal, tarefa média à mão medida,
escalada e dado pessoal fora dos marcadores. Limiares são premissas; os números do piloto são simulados (S09).
"""
from __future__ import annotations

import json
import re

from sqlmodel import Session, select

from .. import guardrails
from ..audit.trilha import EventoAuditoria
from ..core.identidade import nome_da_area
from ..finance import resumo as financas
from ..processos import modelos as pm
from ..roteiros import medicao
from ..roteiros.catalogo import ROTEIROS
from ..runtime import modelos as rm
from ..seed import selo
from ..tools.dados_ficticios import ELEGIVEIS
from . import qualidade, uso

BIG_IDEA = "A Stone pode democratizar a IA sem descentralizar o controle"
AREAS = ("atendimento", "risco")          # o piloto
ROTEIRO_DA_AREA = {"atendimento": "marina", "risco": "rafael"}
SEMANAS = 13
JANELA_DIAS = 28                          # "como está agora": as últimas 4 semanas

META_MINUTOS, EQUILIBRIO_MINUTOS = 7.0, 6.9   # premissas: planilha, "minutos mínimos para se pagar em 36 meses" (Cenários!B36)
META_ESCALADA = 0.08                          # premissa: a mesma taxa do retrabalho manual
META_VAZAMENTOS = 0

NA_META, PARCIAL, ABAIXO = "meta", "parcial", "abaixo"


def situacao(valor: float | None, meta: float, equilibrio: float | None = None, maior_melhor: bool = True) -> str:
    """Na meta, entre o equilíbrio e a meta (parcial) ou abaixo (pede ação). Sem equilíbrio, não há meio-termo."""
    if valor is None:
        return ABAIXO
    passou = (lambda limite: valor >= limite) if maior_melhor else (lambda limite: valor <= limite)
    if passou(meta):
        return NA_META
    return PARCIAL if equilibrio is not None and passou(equilibrio) else ABAIXO


def recomendar(nome: str, metas: list[dict]) -> dict:
    """Tudo na meta: escalar. Alguma entre o equilíbrio e a meta: estender. Alguma abaixo: não escalar e corrigir."""
    ruins = [m for m in metas if m["situacao"] == ABAIXO]
    quase = [m for m in metas if m["situacao"] == PARCIAL]
    if ruins:
        acao, texto, citadas = "parar", "Não escalar %s ainda: corrigir %s" % (nome, " e ".join(m["id_nome"] for m in ruins)), ruins
    elif quase:
        acao, texto, citadas = "estender", "Estender o piloto de %s por 1 mês" % nome, quase
    else:
        acao, texto, citadas = "escalar", "Escalar %s" % nome, metas
    return {"acao": acao, "texto": texto, "porque": ["%s: %s (%s)" % (m["nome"], m["texto"], m["alvo"]) for m in citadas]}


def _num(v: float) -> str:
    return ("%.1f" % v).rstrip("0").rstrip(".").replace(".", ",")


def _pct(v: float | None) -> str:
    return "sem dado" if v is None else "%d%%" % round(v * 100)


def _meta(i: str, nome: str, id_nome: str, valor, texto: str, alvo: str, sit: str) -> dict:
    return {"id": i, "nome": nome, "id_nome": id_nome, "valor": valor, "texto": texto, "alvo": alvo, "situacao": sit}


# Os ids da plataforma (uuid4().hex com 10 ou 12 caracteres) e os hashes (32+) têm trechos só com dígitos que se parecem
# com telefone: saem do texto antes da varredura.
# shortcut: um telefone de 10 dígitos escrito sem nenhuma pontuação também fica fora; CPF (11) continua sendo achado.
ID_DA_PLATAFORMA = re.compile(r"(?<![0-9A-Za-z])(?:[0-9a-f]{32,}|[0-9a-f]{12}|[0-9a-f]{10})(?![0-9A-Za-z])")


def _vazamentos(s: Session, execs: list[rm.Execucao]) -> int:
    """Dados pessoais achados em claro no que fica guardado sobre estas execuções: os registros delas (entrada, passos,
    resultado) e os eventos da trilha que apontam para elas. Evento sem execução (plugin, alerta) é da plataforma: conta sempre."""
    ids = {e.id for e in execs}
    guardado = [e.dados for e in s.exec(select(EventoAuditoria)) if e.dados.get("execucao") in ids | {None}]
    guardado += [[e.entrada, e.passos, e.resultado] for e in execs]
    return sum(x["quantidade"] for v in guardado
               for x in guardrails.mascarar(ID_DA_PLATAFORMA.sub("id", json.dumps(v, ensure_ascii=False)))[2])


def _metas_da_area(s: Session, area: str, execs: list[rm.Execucao], recentes: list[rm.Execucao], serie: list[dict],
                   vazados: int) -> list[dict]:
    adocao = serie[-1]["adocao"]
    fechadas = [e for e in recentes if e.status != rm.AGUARDANDO]
    escalada = sum(e.status in (rm.ESCALADA, rm.FALHOU) for e in fechadas) / len(fechadas) if fechadas else None
    # tarefa média à mão: só os processos com o AS IS medido, ponderada pelas execuções concluídas
    pesos: dict[str, int] = {}
    for e in recentes:
        if e.status == rm.CONCLUIDA and e.dono_id:
            pesos[e.dono_id] = pesos.get(e.dono_id, 0) + 1
    soma = n = 0.0
    for dono_id, vezes in pesos.items():
        p = s.get(pm.Processo, dono_id)
        if p is None:
            continue
        minutos, _declarado, origem = financas._minutos(s, p)
        if origem:
            soma, n = soma + minutos * vezes, n + vezes
    minutos = round(soma / n, 1) if n else None
    return [
        _meta("adocao", "Adoção semanal", "a adoção", adocao, _pct(adocao),
              "meta %s, equilíbrio %s" % (_pct(uso.META_ADOCAO), _pct(uso.EQUILIBRIO_ADOCAO)),
              situacao(adocao, uso.META_ADOCAO, uso.EQUILIBRIO_ADOCAO)),
        _meta("tempo", "Tarefa à mão, medida", "o ganho de tempo", minutos, "sem medição" if minutos is None else _num(minutos) + " min",
              "meta %s min, equilíbrio %s min" % (_num(META_MINUTOS), _num(EQUILIBRIO_MINUTOS)),
              situacao(minutos, META_MINUTOS, EQUILIBRIO_MINUTOS)),
        _meta("qualidade", "Escalada para humano", "a qualidade", escalada, _pct(escalada),
              "meta até %s" % _pct(META_ESCALADA), situacao(escalada, META_ESCALADA, maior_melhor=False)),
        _meta("seguranca", "Dado pessoal fora dos marcadores", "a segurança", vazados, str(vazados), "meta zero",
              situacao(vazados, META_VAZAMENTOS, maior_melhor=False)),
    ]


def _titulo_adocao(series: list[dict]) -> str:
    passou = [x["nome"] for x in series if x["pontos"][-1] >= uso.META_ADOCAO]
    nao = [x["nome"] for x in series if x["nome"] not in passou]
    if not nao:
        return "As duas áreas passaram da meta de adoção"
    if not passou:
        return "Nenhuma área chegou à meta de adoção"
    return "%s passou da meta de adoção; %s ainda não" % (" e ".join(passou), " e ".join(nao))


def _titulo_metas(areas: list[dict]) -> str:
    partes = []
    for a in areas:
        ok = sum(m["situacao"] == NA_META for m in a["metas"])
        partes.append("%s cumpre %s" % (a["nome"], "as %d metas" % ok if ok == len(a["metas"]) else "%d de %d metas" % (ok, len(a["metas"]))))
    return "; ".join(partes)


def _qualidade(s: Session) -> dict | None:
    """A história da correção: a nota por versão do processo da triagem."""
    p = s.exec(select(pm.Processo).where(pm.Processo.nome == "Triagem de chargebacks")).first()
    versoes = qualidade.resumo(s, p)["por_versao"] if p else []
    if len(versoes) < 2:
        return None
    antes, depois = versoes[0]["nota"], versoes[-1]["nota"]
    verbo = "A governança pegou o erro: a nota da triagem foi de %d para %d" if depois > antes else \
        "A correção não resolveu: a nota da triagem foi de %d para %d"
    return {"titulo": verbo % (antes, depois), "processo": p.nome,
            "versoes": [{"versao": v["versao"], "nota": v["nota"]} for v in versoes]}


def _fluxo(s: Session, concluidas: dict[str, int]) -> dict | None:
    """O fluxograma do processo do piloto que mais libera tempo (execuções concluídas × minutos economizados)."""
    melhor = None
    for area, rid in ROTEIRO_DA_AREA.items():
        r = ROTEIROS[rid]
        n = medicao.numeros(s, r)
        f = medicao.fluxo(r, n)
        if f is None or n["agente"] is None:
            continue
        horas = concluidas.get(n["agente"].id, 0) * max(f["delta_min"], 0) / 60
        if melhor is None or horas > melhor["horas"]:
            titulo = "%s: de %s para %s min por tarefa" % (n["agente"].nome, _num(f["as_is_min"]), _num(f["to_be_min"]))
            melhor = {"titulo": titulo, "horas": round(horas, 1), "fluxo": f}
    return melhor


def montar(s: Session) -> dict:
    piloto = selo.piloto(s)
    if not piloto:
        return {"piloto": None, "big_idea": BIG_IDEA}
    todas = uso.execucoes(s, 24 * 7 * SEMANAS)   # o mesmo recorte da tela de Uso: sem sandbox, e rotina agendada não é pessoa ativa
    recentes = uso.execucoes(s, 24 * JANELA_DIAS)
    agendadas = uso.agendadas(s)
    areas, series = [], []
    for area in AREAS:
        serie = uso.semanas(todas, agendadas, area, ELEGIVEIS[area], SEMANAS)
        vazados = _vazamentos(s, [e for e in todas if e.area == area])   # por área: um vazamento no RH não reprova o piloto
        metas = _metas_da_area(s, area, todas, [e for e in recentes if e.area == area], serie, vazados)
        areas.append({"area": area, "nome": nome_da_area(area), "metas": metas, "recomendacao": recomendar(nome_da_area(area), metas)})
        series.append({"nome": nome_da_area(area), "pontos": [x["adocao"] for x in serie]})
    prontas = [a["nome"] for a in areas if a["recomendacao"]["acao"] == "escalar"]
    conclusao = ("O piloto sustenta escalar as duas áreas" if len(prontas) == len(areas) else
                 "O piloto sustenta escalar %s; o resto ainda não" % prontas[0] if prontas else
                 "O piloto ainda não sustenta escalar")
    concluidas: dict[str, int] = {}
    for e in todas:
        if e.status == rm.CONCLUIDA and e.dono_id:
            concluidas[e.dono_id] = concluidas.get(e.dono_id, 0) + 1
    contexto = "Piloto de 3 meses em %s: %d elegíveis, %s execuções." % (
        " e ".join(a["nome"] for a in areas), sum(ELEGIVEIS[a] for a in AREAS),
        "{:,}".format(sum(e.area in AREAS for e in todas)).replace(",", "."))
    return {"piloto": piloto, "big_idea": BIG_IDEA, "contexto": contexto, "conclusao": conclusao, "areas": areas,
            "recomendacao": "; ".join(t if i == 0 else t[0].lower() + t[1:]
                                      for i, t in enumerate(a["recomendacao"]["texto"] for a in areas)) + ".",
            "titulo_metas": _titulo_metas(areas),
            "adocao": {"titulo": _titulo_adocao(series), "meta": uso.META_ADOCAO, "equilibrio": uso.EQUILIBRIO_ADOCAO,
                       "series": series},
            "qualidade": _qualidade(s), "fluxo": _fluxo(s, concluidas)}

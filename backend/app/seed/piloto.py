"""Piloto simulado com atrito (S09): 3 meses de Atendimento e Risco, gerados de forma determinística sobre o estado inicial.

Quatro atritos que a plataforma resolve pelas mesmas funções da tela:
  1. viés do AS IS: a troca de maquininha foi declarada em 12 min e a amostra mede 9 (S03); as duas áreas do piloto
     também medem as próprias tarefas;
  2. a triagem de chargebacks acumula 👎, abre qualidade_baixa, o dono publica a v2 e o alerta fecha (S05, S04);
  3. o Atendimento pede uma planilha interna, que entra pelo degrau 3 (S07);
  4. adoção em curva: Atendimento passa da meta, Risco fica entre o equilíbrio e a meta (S06).

Nada aqui é medição: o histórico é `demo=True`, a medição leva origem "simulado" e a tela mostra o selo "Piloto simulado".
Só duas execuções passam pelo runtime (uma por versão da triagem), no modo simulado, para terem recibo.
Desfeito por "Reiniciar a demo".
"""
from __future__ import annotations

import random
import uuid
from datetime import timedelta

from sqlmodel import Session, select

from ..agents.dono import PROCESSO, Dono
from ..agents.governanca import estimar_custo
from ..audit import trilha
from ..core.db import trava
from ..core.identidade import PERSONAS
from ..core.relogio import agora
from ..finance.resumo import gasto_no_mes
from ..llm import precos
from ..observability import alertas, qualidade
from ..plugins import interno, servico
from ..processos import modelos as pm
from ..processos.blueprint import Bloco, ProcessoBlueprint
from ..processos.compilar import compilar
from ..processos.tipo import ciclo as ciclo_processos
from ..roteiros import linha_de_base
from ..roteiros.catalogo import ROTEIROS
from ..runtime import modelos as rm
from ..runtime import motor
from ..tools import executor
from . import catalogo, historico, selo
from .alertas_demo import USO_DO_ORCAMENTO

SEMENTE = 2026
SEMANAS = 13                 # ≈ 3 meses
SEMANAS_V2 = 4               # as últimas semanas da triagem já rodam a v2
PREFIXO = "piloto-"          # ids das pessoas fictícias do piloto (não são personas: não entram na plataforma)

# usuários ativos por semana, da mais antiga para a atual (premissa do cenário). Elegíveis: 40 e 22.
ATIVOS = {
    "duvida": [3, 4, 5, 6, 7, 8, 9, 10, 11, 11, 12, 12, 12],    # Atendimento termina em 30%
    "triagem": [1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4],         # Risco termina em 18%
}
AVALIACOES_V1 = (9, 11)      # (boas, ruins) -> abre qualidade_baixa
AVALIACOES_V2 = (11, 1)      # -> fecha
REVISOES_DO_DONO = 3         # a cada len(lote) // 3 votos, um é revisão do dono: 4 no lote da v1 (20), 3 no da v2 (12)
MEDIDO_TROCA = {"cadastro": 1.5, "regra": 1.5, "estoque": 1.5, "chamado": 2.5, "avisar_lojista": 1.5, "avisar_canal": 0.5}
AMOSTRAS = 20
MEDIDO_FATOR = {"marina": 0.9, "rafael": 0.88}   # nas áreas do piloto a amostra mede um pouco menos que o declarado (premissa)
MARCA = "Escalas Exemplo"
PEDIDO = {
    "descricao": "A Escalas Exemplo é uma planilha com os turnos da equipe: mostra quem atende em cada horário, aponta furos de "
                 "escala e exporta o arquivo do mês.",
    "finalidade": "Consultar a escala do Atendimento antes de redistribuir a fila.",
}


class ErroPiloto(Exception):
    pass


def _processo(s: Session, chave: str) -> pm.Processo:
    p = s.exec(select(pm.Processo).where(pm.Processo.nome == catalogo.NOME_PROCESSO[chave])).first()
    if p is None or p.versao_publicada is None or p.versao_publicada != p.ultima_versao:
        raise ErroPiloto("O piloto parte do estado inicial: reinicie a demonstração e tente de novo.")
    return p


def _pessoas(dona: str, area: str, n: int) -> list[str]:
    return [dona] + ["%s%s-%02d" % (PREFIXO, area, i) for i in range(2, n + 1)]


def _historico(s: Session, rnd: random.Random, p: pm.Processo, chave: str, semanas: range) -> list[rm.Execucao]:
    """Execuções sintéticas das semanas pedidas (índice 0 = a mais antiga), uma a quatro por pessoa ativa."""
    v = s.get(pm.VersaoProcesso, "%s-v%d" % (p.id, p.versao_publicada))
    bp = compilar(s, ProcessoBlueprint.model_validate(v.blueprint), None, "publicada")
    est = estimar_custo(bp)
    chave_modelo = "forte" if any(x.get("modelo_chave") == "forte" for x in est.por_passo.values()) else "rapido"
    pessoas = _pessoas(p.dono, p.area, max(ATIVOS[chave]))
    hoje, criadas = agora(), []
    for i in semanas:
        atras = SEMANAS - 1 - i
        for pessoa in pessoas[:ATIVOS[chave][i]]:
            for _ in range(rnd.randint(1, 4)):
                inicio = hoje - timedelta(days=7 * atras + rnd.uniform(0.2, 5.8))
                escalou = rnd.random() < 0.06
                status, motivo = (rm.ESCALADA, "O agente não concluiu em 6 tentativas.") if escalou else (rm.CONCLUIDA, None)
                custo_usd = est.custo_brl * rnd.uniform(0.8, 1.25) / precos.usd_para_brl(1.0)
                forte = custo_usd * (1.0 if chave_modelo == "forte" else rnd.uniform(3.5, 6.0))
                t_in, t_out = historico._tokens_do_custo(chave_modelo, custo_usd)
                criadas.append(rm.Execucao(
                    id=uuid.UUID(int=rnd.getrandbits(128)).hex[:12], dono_tipo=PROCESSO, dono_id=p.id, versao=p.versao_publicada,
                    agente_nome=p.nome, area=p.area, persona=pessoa, status=status, motivo=motivo, entrada={},
                    blueprint=bp.model_dump(), passos=historico._passos(bp, est, custo_usd, status, motivo),
                    resultado=None if escalou else "(piloto simulado)", chamadas_modelo=est.chamadas_modelo,
                    custo_usd=round(custo_usd, 8), custo_tudo_forte_usd=round(forte, 8), tokens_entrada=t_in, tokens_saida=t_out,
                    por_modelo={chave_modelo: {"chamadas": est.chamadas_modelo, "custo_usd": round(custo_usd, 8),
                                               "tokens_entrada": t_in, "tokens_saida": t_out}},
                    duracao_estimada_ms=int(rnd.uniform(historico.DURACAO_MIN_MS, historico.DURACAO_MAX_MS)),
                    simulado=True, demo=True, inicio=inicio.isoformat(), fim=inicio.isoformat()))
    with trava:
        for e in criadas:
            s.add(e)
        s.commit()
        for e in criadas:
            s.refresh(e)
    return criadas


def _avaliar(s: Session, rnd: random.Random, p: pm.Processo, execs: list[rm.Execucao], lote: tuple[int, int]) -> None:
    boas, ruins = lote
    concluidas = [e for e in execs if e.status == rm.CONCLUIDA]
    escolhidas = rnd.sample(concluidas, boas + ruins)
    votos = [False] * ruins + [True] * boas
    for i, (e, boa) in enumerate(zip(escolhidas, votos)):
        revisao = i % (len(votos) // REVISOES_DO_DONO) == 0 and e.persona != p.dono
        quem = p.dono if revisao else e.persona
        motivo = None if boa else ("incompleto" if i % 3 else "errado")
        with trava:
            s.add(qualidade.Avaliacao(execucao_id=e.id, pessoa=quem, dono_tipo=PROCESSO, dono_id=p.id, versao=e.versao, boa=boa,
                                      motivo=motivo, revisao=revisao, quando=e.inicio))
            s.commit()
        trilha.registrar(s, "execucao_revisada" if revisao else "execucao_avaliada", quem, p.id,
                         {"execucao": e.id, "versao": e.versao, "boa": boa, "motivo": motivo, "simulado": True}, dono_tipo=PROCESSO)


def _rodar(s: Session, processo_id: str) -> str:
    """Uma execução real (runtime simulado) da triagem, para existir recibo daquela versão."""
    rafael = PERSONAS["rafael"]
    executor.zerar_limites()
    p, bp = ciclo_processos.checar_execucao(s, rafael, processo_id)
    exe, _ = motor.executar(s, rafael, bp, {"lojista_id": "L1001"}, dono=Dono(PROCESSO, p.id, p.versao_publicada), simulado=True)
    return exe.id


def _revisar_orcamento(s: Session, processo_id: str) -> None:
    """O piloto soma execuções ao mês: o CoE revisa o orçamento antes que o corte bloqueie quem usa."""
    p = s.get(pm.Processo, processo_id)
    gasto = gasto_no_mes(s, processo_id, PROCESSO)
    if p.orcamento_mensal_brl and gasto > USO_DO_ORCAMENTO * p.orcamento_mensal_brl:
        ciclo_processos.definir_orcamento(s, PERSONAS["helena"], processo_id, round(gasto / USO_DO_ORCAMENTO, 4))


def _publicar_v2(s: Session, processo_id: str) -> None:
    """O dono corrige: a análise passa a receber a regra de contestação antes de concluir."""
    rafael, lucas = PERSONAS["rafael"], PERSONAS["lucas"]
    p = s.get(pm.Processo, processo_id)
    bp = ProcessoBlueprint.model_validate(ciclo_processos.versao(s, p.id, p.versao_publicada).blueprint)
    regra = Bloco(id="regra", tipo="dados", titulo="Consultar o passo a passo de fraude", ferramenta="buscar_politica",
                  entrada={"area": "risco", "consulta": "Qual o passo a passo ao receber uma denúncia de fraude?"})
    blocos = [b.model_copy(update={"depende_de": [*b.depende_de, "regra"]}) if b.id == "analise" else b for b in bp.blocos]
    v2 = ciclo_processos.editar(s, rafael, p.id, bp.model_copy(update={"blocos": [regra, *blocos]}),
                                "Respostas incompletas: a análise agora recebe o passo a passo de fraude.")
    numero = v2.numero
    ciclo_processos.publicar(s, rafael, p.id)
    if s.get(pm.Processo, processo_id).versao_publicada != numero:   # risco alto: quatro olhos
        ciclo_processos.revisar(s, lucas, processo_id, True, "Só acrescenta leitura da política. Aprovado.")


def _pedir_planilha(s: Session) -> str:
    marina, helena = PERSONAS["marina"], PERSONAS["helena"]
    spec = interno.rascunho_modelo(MARCA, PEDIDO["descricao"], PEDIDO["finalidade"], ["atendimento"], 1)
    spec["nome"] = "Planilha interna de escalas"     # o rascunho se edita antes de enviar, como na tela
    pedido = interno.solicitar(s, marina, MARCA, PEDIDO["descricao"], PEDIDO["finalidade"], ["atendimento"], "interna", spec)
    pedido = interno.decidir_analista(s, helena, pedido.id, True, "Escala sem dado sensível; entra como planilha, com o risco à vista.")
    servico.integrar(s, marina, pedido.plugin_id)
    return pedido.plugin_id


def simular(s: Session) -> dict:
    if selo.piloto(s):
        raise ErroPiloto("O piloto já foi simulado neste banco. Reinicie a demonstração para refazer.")
    duvida, triagem, _troca = (_processo(s, c) for c in ("duvida", "triagem", "troca"))
    de = trilha.ultimo_seq(s)
    rnd = random.Random(SEMENTE)
    corte = SEMANAS - SEMANAS_V2

    # 1. viés do AS IS
    for passo, minutos in MEDIDO_TROCA.items():
        linha_de_base.registrar(s, "thiago", passo, minutos, AMOSTRAS, origem="simulado")
    for roteiro, fator in MEDIDO_FATOR.items():   # as duas áreas do piloto também medem as próprias tarefas
        for passo in ROTEIROS[roteiro].as_is["passos"]:
            linha_de_base.registrar(s, roteiro, passo["id"], round(passo["minutos"] * fator, 2), AMOSTRAS, origem="simulado")
    # 4. adoção em curva (o Atendimento inteiro e a triagem até a v1)
    total = len(_historico(s, rnd, duvida, "duvida", range(SEMANAS)))
    _revisar_orcamento(s, duvida.id)   # antes de qualquer avaliação das regras de alerta
    v1 = _historico(s, rnd, triagem, "triagem", range(corte))
    # 2. reprova, alerta, correção
    recibo_v1 = _rodar(s, triagem.id)
    _avaliar(s, rnd, s.get(pm.Processo, triagem.id), v1, AVALIACOES_V1)
    alertas.avaliar(s)
    _publicar_v2(s, triagem.id)
    triagem = s.get(pm.Processo, triagem.id)
    v2 = _historico(s, rnd, triagem, "triagem", range(corte, SEMANAS))
    _revisar_orcamento(s, triagem.id)
    recibo_v2 = _rodar(s, triagem.id)
    _avaliar(s, rnd, s.get(pm.Processo, triagem.id), v2, AVALIACOES_V2)
    # 3. sistema fora do catálogo
    plugin = _pedir_planilha(s)
    alertas.avaliar(s)

    dados = {"quando": agora().isoformat(), "de": de, "recibos": {"v1": recibo_v1, "v2": recibo_v2}, "plugin": plugin,
             "execucoes": total + len(v1) + len(v2)}
    trilha.registrar(s, "piloto_simulado", "sistema", dados={"execucoes": dados["execucoes"], "semanas": SEMANAS, "semente": SEMENTE})
    selo.gravar_piloto(s, {**dados, "ate": trilha.ultimo_seq(s)})
    return selo.piloto(s)

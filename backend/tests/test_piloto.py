"""S09: o piloto simulado é determinístico e cada atrito termina no estado que a tela mostra."""
from sqlmodel import select

from app.audit import trilha
from app.observability import alertas, qualidade
from app.plugins.catalogo import PLUGINS
from app.processos import modelos as pm
from app.runtime import modelos as rm
from app.seed import piloto, selo
from app.tools import dados_ficticios, executor
from tests.conftest import como

V1 = "/api/v1"


def _ok(r):
    assert r.status_code == 200, r.text
    return r.json()


def _simular(api):
    dados_ficticios.zerar()
    executor.zerar_limites()
    _ok(api.post(V1 + "/demo/reiniciar", headers=como("helena")))
    return _ok(api.post(V1 + "/demo/piloto", headers=como("helena")))["piloto"]


def _numeros(api, p):
    uso = _ok(api.get(V1 + "/financas/uso?dias=90", headers=como("helena")))
    adocao = {a["area"]: [x["ativos"] for x in a["semanas"]] for a in uso["areas"] if a["area"] in ("atendimento", "risco")}
    triagem = next(x for x in _ok(api.get(V1 + "/financas/resumo?dias=90", headers=como("helena")))["por_agente"]
                   if x["nome"] == "Triagem de chargebacks")
    return adocao, p["execucoes"], triagem["execucoes"], triagem["custo_brl"]


def test_so_o_coe_simula_e_a_mesma_semente_da_os_mesmos_numeros(api, sessao):
    assert _ok(api.get(V1 + "/demo/piloto", headers=como("marina")))["piloto"] is None
    assert api.post(V1 + "/demo/piloto", headers=como("marina")).status_code == 403
    primeiro = _numeros(api, _simular(api))
    assert api.post(V1 + "/demo/piloto", headers=como("helena")).status_code == 409      # não soma duas vezes
    assert api.post(V1 + "/demo/historico", headers=como("helena")).status_code == 409
    assert _numeros(api, _simular(api)) == primeiro

    _ok(api.post(V1 + "/demo/reiniciar", headers=como("helena")))
    sessao.expire_all()
    assert selo.piloto(sessao) is None
    assert not sessao.exec(select(rm.Execucao).where(rm.Execucao.persona.startswith("piloto-"))).first()
    assert not any(p.interno for p in PLUGINS.values())


def test_cada_atrito_termina_no_estado_esperado(api, sessao):
    p = _simular(api)

    # 1. viés do AS IS: declarado 12, amostra 9, e o ROI usa o que mediu
    troca = next(x for x in _ok(api.get(V1 + "/financas/resumo", headers=como("helena")))["por_agente"]
                 if x["nome"] == "Troca de maquininha com estoque")
    assert (troca["minutos_declarado"], troca["minutos_manual"], troca["origem_medicao"]) == (12, 9, "simulado")

    # 2. reprova, alerta aberto e fechado, v2 publicada, nota volta, recibos íntegros e diferentes
    triagem = sessao.exec(select(pm.Processo).where(pm.Processo.nome == "Triagem de chargebacks")).first()
    (alerta,) = [a for a in sessao.exec(select(alertas.Alerta)) if a.regra == "qualidade_baixa"]
    assert alerta.processo_id == triagem.id and alerta.resolvido_em and triagem.versao_publicada == 2
    notas = qualidade.resumo(sessao, triagem)["por_versao"]
    assert [n["versao"] for n in notas] == [1, 2] and notas[0]["nota"] < 60 < 85 < notas[1]["nota"]
    recibos = [_ok(api.get("%s/execucoes/%s/recibo" % (V1, p["recibos"][v]), headers=como("rafael"))) for v in ("v1", "v2")]
    assert all(r["integro"] for r in recibos)
    assert len(recibos[1]["passos"]) == len(recibos[0]["passos"]) + 1 and recibos[0]["hash_blueprint"] != recibos[1]["hash_blueprint"]

    assert recibos[1]["passos"][0]["saida"]["resultados"]                      # a v2 de fato recebeu a regra

    # 3. planilha interna no degrau 3, integrada
    plugin = _ok(api.get("%s/plugins/%s" % (V1, p["plugin"]), headers=como("marina")))
    assert plugin["degrau"]["n"] == 3 and plugin["estado"] == "integrado" and plugin["nome"] == "Planilha interna de escalas"

    # 4. adoção: Atendimento passa da meta, Risco fica entre o equilíbrio e a meta
    areas = {a["area"]: a for a in _ok(api.get(V1 + "/financas/uso?dias=90", headers=como("helena")))["areas"]}
    assert areas["atendimento"]["adocao"] >= 0.25 > areas["risco"]["adocao"] >= 0.15
    assert [x["ativos"] for x in areas["atendimento"]["semanas"]] == piloto.ATIVOS["duvida"]
    assert [x["ativos"] for x in areas["risco"]["semanas"]] == piloto.ATIVOS["triagem"]

    # o histórico do piloto não estoura o orçamento do mês: quem usa continua executando
    uso_do_mes = _ok(api.get(V1 + "/financas/resumo", headers=como("helena")))["por_agente"]
    assert all(x["uso_orcamento"] < 1 for x in uso_do_mes if x["uso_orcamento"] is not None)
    duvida = next(x["id"] for x in uso_do_mes if x["nome"] == "Resposta a dúvidas de lojistas")
    _ok(api.post("%s/processos/%s/executar" % (V1, duvida), headers=como("marina"),
                 json={"entrada": {"lojista_id": "L1001", "pergunta": "Quando cai meu repasse?"}}))

    # a trilha continua íntegra e o que o gerador fez não conta como onboarding de ninguém
    assert trilha.verificar(sessao)["integra"]
    assert _ok(api.get(V1 + "/primeiros-passos", headers=como("rafael")))["feitos"] == 0

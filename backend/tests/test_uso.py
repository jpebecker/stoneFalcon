"""S06: adoção semanal (ativos ÷ elegíveis), quem conta como ativo e quem vê o quê."""
from datetime import timedelta

from app.core.identidade import PERSONAS, Classificacao, Persona
from app.core.relogio import agora
from app.observability import uso
from app.runtime import modelos as rm
from tests.conftest import como


def _exe(i, persona, dias_atras, area="atendimento", ate=None):
    return rm.Execucao(id="u%d" % i, persona=persona, area=area, inicio=((ate or agora()) - timedelta(days=dias_atras)).isoformat())


def test_agregacao_semanal_com_historico_sintetico():
    ate = agora()
    execs = [_exe(1, "marina", 1, ate=ate), _exe(2, "marina", 2, ate=ate),   # a mesma pessoa conta uma vez
             _exe(3, "p-ana", 3, ate=ate),                                    # fora do cadastro de personas: área da execução
             _exe(4, "rafael", 1, ate=ate),                                   # pessoa de outra área, rodando processo desta
             _exe(5, "p-bia", 2, ate=ate),                                    # rotina que rodou sozinha
             _exe(6, "p-caio", 7, ate=ate), _exe(7, "p-duda", 13, ate=ate)]   # semana anterior (o limite pertence a ela)
    serie = uso.semanas(execs, {"u5"}, "atendimento", 8, 3, ate)
    assert [(x["ativos"], x["adocao"]) for x in serie] == [(0, 0.0), (2, 0.25), (2, 0.25)]


def test_quem_ve_o_que(api, sessao):
    assert api.post("/api/v1/demo/reiniciar", headers=como("helena")).status_code == 200
    coe = api.get("/api/v1/financas/uso", headers=como("helena")).json()
    assert coe["escopo"] == "empresa" and len(coe["areas"]) == 6 and coe["tem_demo"] and coe["criadores"]
    a = next(x for x in coe["areas"] if x["area"] == "atendimento")
    assert a["elegiveis"] == 40 and a["ativos"] == 1 and a["adocao"] == 0.025 and a["cota_brl"] > 0
    assert [t["execucoes"] for t in coe["top"]] == sorted((t["execucoes"] for t in coe["top"]), reverse=True)

    dona = api.get("/api/v1/financas/uso", headers=como("marina")).json()
    assert dona["escopo"] == "area" and [x["area"] for x in dona["areas"]] == ["atendimento"]
    assert {x["id"] for x in dona["pessoas"]} == {"marina"} and PERSONAS["marina"].area == "atendimento"

    comum = uso.resumo(sessao, Persona("marina", "Marina", "atendimento", "Atendimento", "x", Classificacao.INTERNA,
                                       frozenset({"usuario"})))
    assert comum["escopo"] == "proprio" and comum["areas"] == []
    assert [x["id"] for x in comum["pessoas"]] == ["marina"]

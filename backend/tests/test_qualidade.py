"""S05: avaliação dos retornos, amostra do dono, nota por versão e a regra qualidade_baixa."""
import pytest
from sqlmodel import select

from app.observability import alertas, qualidade
from app.runtime import modelos as rm
from app.tools import dados_ficticios, executor
from tests.conftest import como

ENTRADA = {"lojista_id": "L1001", "pergunta": "Em quanto tempo o estorno cai?"}


@pytest.fixture()
def demo(api):
    dados_ficticios.zerar()
    executor.zerar_limites()
    assert api.post("/api/v1/demo/reiniciar", headers=como("helena")).status_code == 200
    return api


def _processo(api, nome="Resposta a dúvidas de lojistas", quem="marina"):
    return next(x for x in api.get("/api/v1/processos", headers=como(quem)).json() if x["nome"] == nome)


def _executar(api, pid, quem="marina", entrada=ENTRADA):
    executor.zerar_limites()
    r = api.post("/api/v1/processos/%s/executar" % pid, json={"entrada": entrada}, headers=como(quem))
    assert r.status_code == 200 and r.json()["status"] == "concluida", r.text
    return r.json()["id"]


def _avaliar(api, eid, boa, motivo=None, quem="marina"):
    return api.post("/api/v1/execucoes/%s/avaliacao" % eid, json={"boa": boa, "motivo": motivo}, headers=como(quem))


def _abertos(sessao, pid):
    sessao.expire_all()
    return [a for a in sessao.exec(select(alertas.Alerta).where(alertas.Alerta.resolvido_em.is_(None)))
            if a.regra == "qualidade_baixa" and a.processo_id == pid]


def test_uma_avaliacao_por_pessoa_com_motivo_de_lista_e_na_trilha(demo, sessao):
    pid = _processo(demo)["id"]
    eid = _executar(demo, pid)
    assert demo.get("/api/v1/execucoes/%s/avaliacao" % eid, headers=como("marina")).json()["papel"] == "autor"
    assert _avaliar(demo, eid, False).status_code == 422
    assert _avaliar(demo, eid, False, "texto livre").status_code == 422
    assert _avaliar(demo, eid, False, "errado").status_code == 200
    assert _avaliar(demo, eid, True).status_code == 409
    assert _avaliar(demo, eid, True, quem="carla").status_code == 403          # outra área nem vê
    assert _avaliar(demo, eid, True, quem="helena").status_code == 403         # vê, mas não executou nem é dona
    eventos = demo.get("/api/v1/auditoria?tipo=execucao_avaliada", headers=como("helena")).json()
    assert [e["dados"]["execucao"] for e in eventos["eventos"]] == [eid] and eventos["cadeia"]["integra"]


def test_historico_de_demonstracao_nao_se_avalia(demo, sessao):
    pid = _processo(demo)["id"]
    antiga = sessao.exec(select(rm.Execucao).where(rm.Execucao.dono_id == pid).where(rm.Execucao.demo == True)).first()  # noqa: E712
    assert _avaliar(demo, antiga.id, True, quem=antiga.persona).status_code == 403


def test_dono_revisa_a_amostra_e_a_revisao_pesa_o_dobro(demo, sessao):
    p = _processo(demo, "Registro de incidente de sistema", "thiago")
    entrada = {"sistema": "Cadastro de lojistas", "descricao": "Tempo esgotado.", "severidade": "alta"}
    eid = _executar(demo, p["id"], "lucas", entrada)        # área com quem o processo é compartilhado
    amostra = demo.get("/api/v1/qualidade/amostra", headers=como("thiago")).json()
    assert [i["id"] for d in amostra if d["id"] == p["id"] for i in d["itens"]] == [eid]
    assert demo.get("/api/v1/execucoes/%s/avaliacao" % eid, headers=como("thiago")).json()["papel"] == "revisor"
    assert _avaliar(demo, eid, True, quem="lucas").status_code == 200
    assert _avaliar(demo, eid, False, "incompleto", quem="thiago").status_code == 200
    assert demo.get("/api/v1/qualidade/amostra", headers=como("thiago")).json() == [
        d for d in amostra if d["id"] != p["id"]]
    i = qualidade.resumo(sessao, sessao.get(qualidade.pm.Processo, p["id"]))["atual"]
    assert (i["nota"], i["negativas"], i["motivo_comum"]) == (33, 1, "incompleto")   # 1 de peso 1 em 3


def test_qualidade_baixa_abre_e_a_v2_fecha(demo, sessao):
    pid = _processo(demo)["id"]
    saude = lambda: demo.get("/api/v1/saude/agentes/%s" % pid, headers=como("marina")).json()   # noqa: E731
    antes = saude()["score"]["nota"]
    for boa in (False, False, False, True, True):
        assert _avaliar(demo, _executar(demo, pid), boa, None if boa else "errado").status_code == 200
    (alerta,) = _abertos(sessao, pid)
    assert "3 de 5" in alerta.detalhe and alerta.destinatarios == ["marina"]
    s = saude()
    assert s["qualidade"]["frase"] == "qualidade 40/100: 3 de 5 avaliações negativas, motivo mais comum: errado"
    assert s["score"]["nota"] < antes
    acao = next(a for a in demo.get("/api/v1/alertas", headers=como("marina")).json() if a["id"] == alerta.id)["acao"]
    assert (acao["rotulo"], acao["rota"]) == ("Abrir no Estúdio para corrigir", "/processos/%s/editar" % pid)

    bp = demo.get("/api/v1/processos/%s" % pid, headers=como("marina")).json()["versoes"][0]["blueprint"]
    r = demo.put("/api/v1/processos/%s" % pid, json={"blueprint": {**bp, "objetivo": "Responder citando a regra."}}, headers=como("marina"))
    assert r.status_code == 200, r.text
    assert demo.post("/api/v1/processos/%s/publicar" % pid, headers=como("marina")).status_code == 200
    assert _abertos(sessao, pid)                  # publicar sozinho não apaga o problema
    for _ in range(qualidade.MINIMO):
        assert _avaliar(demo, _executar(demo, pid), True).status_code == 200
    assert _abertos(sessao, pid) == []
    assert [(v["versao"], v["nota"]) for v in saude()["qualidade"]["por_versao"]] == [(1, 40), (2, 100)]

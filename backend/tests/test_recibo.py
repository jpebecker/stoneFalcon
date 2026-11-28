"""S04: recibo de decisão da execução."""
import json

import pytest

from app.audit import trilha
from app.core.identidade import PERSONAS
from app.runtime import modelos as rm
from app.tools import dados_ficticios, executor
from tests.conftest import como

CPF, CARTAO = "529.982.247-25", "4111 1111 1111 1111"


@pytest.fixture()
def demo(api):
    dados_ficticios.zerar()
    executor.zerar_limites()
    assert api.post("/api/v1/demo/reiniciar", headers=como("helena")).status_code == 200
    return api


def _triagem(api, entrada):
    p = next(x for x in api.get("/api/v1/processos", headers=como("rafael")).json() if x["nome"] == "Triagem de chargebacks")
    r = api.post("/api/v1/processos/%s/executar" % p["id"], json={"entrada": entrada}, headers=como("rafael"))
    assert r.status_code == 200, r.text
    return r.json()


def _recibo(api, eid, quem="rafael"):
    r = api.get("/api/v1/execucoes/%s/recibo" % eid, headers=como(quem))
    assert r.status_code == 200, r.text
    return r.json()


def test_condicao_aprovacao_permissao_e_hash_na_trilha(demo, sessao):
    exe = _triagem(demo, {"lojista_id": "L1003"})
    assert exe["status"] == "aguardando_aprovacao"
    aberto = _recibo(demo, exe["id"])
    assert aberto["hash_na_trilha"] is None and aberto["integro"] is None
    assert demo.post("/api/v1/execucoes/%s/decisao" % exe["id"], json={"aprovar": True}, headers=como("rafael")).status_code == 200

    r = _recibo(demo, exe["id"])
    passos = {p["id"]: p for p in r["passos"]}
    assert passos["risco_alto"]["condicao"]["resultado"] == "sim"
    assert "Risco ALTO" in passos["risco_alto"]["condicao"]["visto"]
    assert [(a["quem"], a["decisao"]) for a in passos["retencao"]["aprovacoes"]] == [("rafael", "aprovado")]
    permissao = passos["cadastro"]["ferramentas"][0]["permissao"]
    assert permissao["pessoa"] == "rafael" and permissao["nivel"] and permissao["classificacao"]
    assert passos["analise"]["modelo"] and passos["analise"]["motivos_modelo"]
    assert r["dono"]["versao"] == 1 and len(r["hash_blueprint"]) == 64
    assert r["integro"] is True and r["hash_na_trilha"] == r["hash"]
    assert trilha.verificar(sessao)["integra"]


@pytest.mark.parametrize("campo", ["resultado", "passos", "entrada", "apagada"])
def test_recibo_adulterado_quebra_a_verificacao(demo, sessao, campo):
    exe = _triagem(demo, {"lojista_id": "L1001"})
    assert exe["status"] == "concluida" and trilha.verificar(sessao)["integra"]
    linha = sessao.get(rm.Execucao, exe["id"])
    if campo == "apagada":
        sessao.delete(linha)
    else:
        if campo == "resultado":
            linha.resultado = "Outro resultado."
        elif campo == "entrada":
            linha.entrada = {"lojista_id": "L1002"}
        else:
            linha.passos = {**linha.passos, "risco_alto": {**linha.passos["risco_alto"], "saida": {"resultado": "sim"}}}
        sessao.add(linha)
    sessao.commit()
    v = trilha.verificar(sessao)
    assert not v["integra"] and v["quebra_em"]


def test_sem_dado_pessoal_so_marcadores(demo):
    p = next(x for x in demo.get("/api/v1/processos", headers=como("marina")).json() if x["nome"] == "Resposta a dúvidas de lojistas")
    exe = demo.post("/api/v1/processos/%s/executar" % p["id"], headers=como("marina"),
                    json={"entrada": {"lojista_id": "L1001", "pergunta": "Meu CPF é %s e o cartão %s: quando cai?" % (CPF, CARTAO)}}).json()
    r = _recibo(demo, exe["id"], "marina")
    bruto = json.dumps(r, ensure_ascii=False)
    for dado in (CPF, CARTAO, "52998224725", "4111111111111111"):
        assert dado not in bruto
    assert "[CPF_1]" in bruto and "[CARTAO_1]" in bruto and r["marcadores_na_entrada"] == 2


def test_recibo_segue_a_visibilidade_da_execucao(demo):
    exe = _triagem(demo, {"lojista_id": "L1001"})
    assert PERSONAS["carla"].area != PERSONAS["rafael"].area
    assert demo.get("/api/v1/execucoes/%s/recibo" % exe["id"], headers=como("carla")).status_code == 403
    assert demo.get("/api/v1/execucoes/nao-existe/recibo", headers=como("rafael")).status_code == 404

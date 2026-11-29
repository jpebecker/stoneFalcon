"""S01: AS IS estruturado por passo, `substitui` nos blocos e tempo manual derivado do AS IS."""
import pytest
from pydantic import ValidationError

from app.finance.premissas import Premissas
from app.processos.blueprint import ProcessoBlueprint
from app.processos.diff import comparar
from app.roteiros import linha_de_base
from app.roteiros.catalogo import ORIGENS, ROTEIROS
from app.seed.catalogo import processo
from tests.conftest import como

TOTAIS = {"marina": 8, "rafael": 25, "carla": 10, "thiago": 12, "lucas": 0, "helena": 0, "pitch": 12}


def _fluxo(**extra):
    bloco = {"id": "a", "tipo": "saida", "titulo": "Responder", "texto": "ok", **extra.pop("bloco", {})}
    return {"nome": "Fluxo", "objetivo": "Testar o AS IS.", "area": "atendimento", "blocos": [bloco], "minutos_manual": 99, **extra}


@pytest.mark.parametrize("rid", TOTAIS)
def test_passos_estruturados_somam_o_total_de_antes(rid):
    a = ROTEIROS[rid].as_is
    assert a["minutos"] == TOTAIS[rid] == sum(p["minutos"] for p in a["passos"])
    assert len({p["id"] for p in a["passos"]}) == len(a["passos"])
    assert all(p["titulo"] and p["quem"] and p["sistema"] and p["origem"] in ORIGENS for p in a["passos"])


def test_substitui_so_aceita_passos_do_as_is_ligado():
    assert ProcessoBlueprint.model_validate(_fluxo()).blocos[0].substitui == []   # processo antigo, sem o campo
    ProcessoBlueprint.model_validate(_fluxo(roteiro_id="marina", bloco={"substitui": ["redigir"]}))
    for extra in ({"roteiro_id": "marina", "bloco": {"substitui": ["nao_existe"]}}, {"bloco": {"substitui": ["redigir"]}}):
        with pytest.raises(ValidationError, match="não está no AS IS ligado"):
            ProcessoBlueprint.model_validate(_fluxo(**extra))


def test_tempo_manual_vem_do_as_is_e_sem_ele_vale_o_digitado():
    assert ProcessoBlueprint.model_validate(_fluxo(roteiro_id="rafael")).minutos_manual == 25
    assert ProcessoBlueprint.model_validate(_fluxo()).minutos_manual == 99
    assert ProcessoBlueprint.model_validate(_fluxo(roteiro_id="lucas")).minutos_manual == 99


@pytest.mark.parametrize("chave,esperado", [("duvida", 8), ("triagem", 25), ("ferias", 10), ("troca", 12), ("incidente", 15), ("custo_ia", 30)])
def test_processos_da_demo_mantem_os_minutos_e_marcam_o_que_substituem(chave, esperado):
    pbp = ProcessoBlueprint.model_validate(processo(chave, "agente"))
    assert pbp.minutos_manual == esperado
    assert any(b.substitui for b in pbp.blocos) == (chave not in ("incidente", "custo_ia"))


@pytest.mark.parametrize("rid", ["marina", "rafael", "carla", "thiago"])
def test_fluxograma_dos_quatro_processos(api, rid):
    f = api.get("/api/v1/roteiros/%s/resultado" % rid, headers={"X-Usuario": rid}).json()["fluxo"]
    assert 0 < len(f["passos"]) <= 8 and 0 < len(f["blocos"]) <= 8
    assert all(len(x["titulo"].split()) <= 6 for x in f["passos"] + f["blocos"]), [x["titulo"] for x in f["passos"] + f["blocos"]]
    assert any(b["substitui"] for b in f["blocos"])
    assert f["delta_min"] == pytest.approx(f["as_is_min"] - f["to_be_min"], abs=0.01) and f["delta_min"] > 0
    assert f["origem_as_is"] == "hipótese" and "conferência" in f["origem_to_be"]


def test_sem_tempo_no_as_is_nao_ha_fluxograma(api):
    assert api.get("/api/v1/roteiros/lucas/resultado", headers={"X-Usuario": "lucas"}).json()["fluxo"] is None


def _medir(sessao, minutos: dict):
    for passo, m in minutos.items():
        linha_de_base.registrar(sessao, "marina", passo, m, 5)


def test_sem_medicao_vale_o_declarado(sessao):
    base = linha_de_base.as_is(sessao, ROTEIROS["marina"])
    assert (base["minutos"], base["minutos_declarado"], base["origem"]) == (8, 8, "hipótese")


def test_total_so_e_medido_com_todos_os_passos(sessao):
    _medir(sessao, {"politica": 1})
    base = linha_de_base.as_is(sessao, ROTEIROS["marina"])
    assert (base["minutos"], base["minutos_declarado"]) == (7, 8)
    assert base["origem"] == "hipótese + 1 de 6 passos medidos"
    _medir(sessao, {p["id"]: 1 for p in ROTEIROS["marina"].as_is["passos"]})
    base = linha_de_base.as_is(sessao, ROTEIROS["marina"])
    assert (base["minutos"], base["origem"]) == (6, "medido")


@pytest.mark.parametrize("args", [("marina", "nao_existe", 1, 5), ("ninguem", "ler", 1, 5), ("marina", "ler", 0, 5),
                                  ("marina", "ler", float("nan"), 5), ("marina", "ler", 1, 0)])
def test_medicao_invalida_e_recusada(sessao, args):
    with pytest.raises(ValueError):
        linha_de_base.registrar(sessao, *args)


def test_medido_menor_reduz_horas_e_retorno_na_proporcao(api, sessao):
    assert api.post("/api/v1/demo/reiniciar", headers=como("helena")).status_code == 200
    ler = lambda rota: api.get("/api/v1" + rota, headers=como("helena")).json()   # noqa: E731
    linha = lambda: next(x for x in ler("/financas/resumo")["por_agente"] if x["nome"] == "Resposta a dúvidas de lojistas")   # noqa: E731
    antes = linha()
    assert antes["minutos_manual"] == 8 and antes["origem_medicao"] is None and antes["concluidas"] > 0

    _medir(sessao, {"politica": 1, "redigir": 1})   # 8 min declarados -> 6 min
    depois = linha()
    pr = Premissas()
    razao = (6 - pr.minutos_revisao_humana) / (8 - pr.minutos_revisao_humana)
    assert (depois["minutos_manual"], depois["minutos_declarado"]) == (6, 8)
    assert depois["horas_liberadas"] == pytest.approx(antes["horas_liberadas"] * razao, abs=0.1)
    assert depois["ganho_brl"] == pytest.approx(antes["ganho_brl"] * razao, abs=0.02)
    assert depois["roi"] < antes["roi"]
    cartao = ler("/roteiros/marina/resultado")
    assert (cartao["fluxo"]["as_is_min"], cartao["fluxo"]["as_is_declarado_min"]) == (6, 8)
    assert cartao["linhas"][0]["as_is"] == 6
    assert next(p for p in ler("/roteiros/consolidado")["processos"] if p["roteiro"] == "marina")["calculadora"]["minutos_por_tarefa"] == 6


def test_substitui_entra_no_diff():
    mudancas = comparar(_fluxo(roteiro_id="marina"), _fluxo(roteiro_id="marina", bloco={"substitui": ["redigir"]}))
    assert [(m["campo"], m["depois"]) for m in mudancas] == [("passos do AS IS substituídos", ["redigir"])]

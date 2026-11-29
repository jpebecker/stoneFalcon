"""S10: a recomendação sai por regra das metas, e a tela de decisão conta a história do piloto com os números dele."""
import pytest

from app.observability import decisao
from app.tools import dados_ficticios, executor
from tests.conftest import como

V1 = "/api/v1"


def _metas(*situacoes):
    return [{"id_nome": "a meta %d" % i, "nome": "Meta %d" % i, "texto": "x", "alvo": "y", "situacao": s} for i, s in enumerate(situacoes)]


@pytest.mark.parametrize("situacoes,acao,inicio", [
    ((decisao.NA_META,) * 4, "escalar", "Escalar Risco"),
    ((decisao.NA_META, decisao.PARCIAL, decisao.NA_META, decisao.NA_META), "estender", "Estender o piloto de Risco por 1 mês"),
    ((decisao.PARCIAL, decisao.NA_META, decisao.ABAIXO, decisao.NA_META), "parar", "Não escalar Risco ainda: corrigir a meta 2"),
])
def test_recomendacao_nos_tres_casos(situacoes, acao, inicio):
    r = decisao.recomendar("Risco", _metas(*situacoes))
    assert r["acao"] == acao and r["texto"].startswith(inicio) and r["porque"]


def test_situacao_contra_meta_e_equilibrio():
    assert [decisao.situacao(v, 0.25, 0.15) for v in (0.25, 0.18, 0.14, None)] == ["meta", "parcial", "abaixo", "abaixo"]
    assert [decisao.situacao(v, 0.08, maior_melhor=False) for v in (0.08, 0.09)] == ["meta", "abaixo"]


def test_vazamento_conta_dado_em_claro_e_ignora_ids(sessao):
    from app.audit import trilha
    trilha.registrar(sessao, "alerta_aberto", "sistema", dados={"alerta": "3528240218", "execucao": "799713662200", "arquivo": "5193280730", "chave": "interno:3528240218:seg",
                                                                 "recibo_hash": "70da28c7ea6419175969da9b" + "a" * 40})
    assert decisao._vazamentos(sessao, []) == 0
    trilha.registrar(sessao, "ferramenta_executada", "sistema", dados={"erro": "titular 529.982.247-25"})
    assert decisao._vazamentos(sessao, []) == 1
    trilha.registrar(sessao, "ferramenta_executada", "sistema", dados={"execucao": "de-outra-area", "erro": "titular 529.982.247-25"})
    assert decisao._vazamentos(sessao, []) == 1   # o evento de uma execução só conta para a área dela


def _sandbox_escalado(sessao, area: str, n: int) -> None:
    """Testes de sandbox que escalaram, de n pessoas da área: não são uso nem entram na meta de escalada."""
    from sqlmodel import select
    from app.core.relogio import agora
    from app.runtime import modelos as rm
    base = sessao.exec(select(rm.Execucao).where(rm.Execucao.area == area)).first()
    for i in range(n):
        sessao.add(rm.Execucao(**{**base.model_dump(), "id": "sandbox%05d" % i, "agente_id": "sandbox", "dono_tipo": "agente",
                                  "dono_id": "sandbox", "persona": "teste-%s-%d" % (area, i), "status": rm.ESCALADA, "demo": False,
                                  "inicio": agora().isoformat()}))
    sessao.commit()


def test_sem_piloto_nao_ha_decisao_e_com_piloto_os_numeros_sustentam(api, sessao):
    dados_ficticios.zerar()
    executor.zerar_limites()
    assert api.post(V1 + "/demo/reiniciar", headers=como("helena")).status_code == 200
    assert api.get(V1 + "/decisao", headers=como("helena")).json()["piloto"] is None
    assert api.post(V1 + "/demo/piloto", headers=como("helena")).status_code == 200
    d = api.get(V1 + "/decisao", headers=como("helena")).json()

    metas = {a["area"]: {m["id"]: m for m in a["metas"]} for a in d["areas"]}
    assert metas["atendimento"]["adocao"]["situacao"] == "meta" and metas["risco"]["adocao"]["situacao"] == "parcial"
    assert all(m["tempo"]["situacao"] == "meta" and m["seguranca"]["valor"] == 0 for m in metas.values())
    assert {a["area"]: a["recomendacao"]["acao"] for a in d["areas"]} == {"atendimento": "escalar", "risco": "estender"}
    assert d["recomendacao"] == "Escalar Atendimento; estender o piloto de Prevenção a Fraudes por 1 mês."
    assert d["adocao"]["titulo"].startswith("Atendimento passou da meta")
    assert d["titulo_metas"] == "Atendimento cumpre as 4 metas; Prevenção a Fraudes cumpre 3 de 4 metas"
    assert d["qualidade"]["versoes"][0]["nota"] < d["qualidade"]["versoes"][-1]["nota"]
    assert d["fluxo"]["fluxo"]["passos"] and d["fluxo"]["fluxo"]["delta_min"] > 0

    from app.audit import trilha
    trilha.registrar(sessao, "ferramenta_executada", "carla", dados={"execucao": "uma-do-rh", "erro": "titular 529.982.247-25"})
    _sandbox_escalado(sessao, "risco", 10)   # mesmo recorte da tela de Uso; e o vazamento no RH não reprova o piloto
    depois = api.get(V1 + "/decisao", headers=como("helena")).json()
    assert [a["metas"] for a in depois["areas"]] == [a["metas"] for a in d["areas"]]

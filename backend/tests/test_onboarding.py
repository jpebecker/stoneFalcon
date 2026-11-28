"""S08: primeiros passos lidos da trilha, zerados pelo reinício, e o tempo até a primeira publicação."""
from app.tools import dados_ficticios, executor
from tests.conftest import como

V1 = "/api/v1"


def _ok(r):
    assert r.status_code == 200, r.text
    return r.json()


def _feitos(api, quem="marina"):
    return {x["id"] for x in _ok(api.get(V1 + "/primeiros-passos", headers=como(quem)))["passos"] if x["feito"]}


def test_cada_passo_fecha_pelo_que_aconteceu_e_o_reinicio_zera(api):
    dados_ficticios.zerar()
    executor.zerar_limites()
    _ok(api.post(V1 + "/demo/reiniciar", headers=como("helena")))
    assert _feitos(api) == set()                       # o que o seed criou em nome da Marina não conta

    modelo = _ok(api.get(V1 + "/estudio/padroes", headers=como("marina")))[0]
    sug = _ok(api.post(V1 + "/estudio/sugerir", json={"descricao": modelo["exemplo"]}, headers=como("marina")))
    assert _feitos(api) == {"modelo"}
    bp, entrada = sug["trabalhador"], sug.get("entrada_sugerida") or {}
    entrada = {c["id"]: entrada.get(c["id"]) or "L1001" for c in bp["campos"]}
    _ok(api.post(V1 + "/estudio/testar", json={"blueprint": bp, "entrada": entrada}, headers=como("marina")))
    assert _feitos(api) == {"modelo", "sandbox"}

    aid = _ok(api.post(V1 + "/agentes", json={"blueprint": bp, "nota": "primeiro"}, headers=como("marina")))["id"]
    _ok(api.post("%s/agentes/%s/publicar" % (V1, aid), headers=como("marina")))
    assert _feitos(api) == {"modelo", "sandbox", "publicar"}
    executor.zerar_limites()
    eid = _ok(api.post("%s/agentes/%s/executar" % (V1, aid), json={"entrada": entrada}, headers=como("marina")))["id"]
    ver = lambda quem: _ok(api.post(V1 + "/primeiros-passos/custo", json={"execucao": eid}, headers=como(quem)))["registrado"]  # noqa: E731
    assert not ver("carla") and ver("marina") and not ver("marina")     # só a própria, uma vez
    _ok(api.post("%s/execucoes/%s/avaliacao" % (V1, eid), json={"boa": True}, headers=como("marina")))
    assert _feitos(api) == {"modelo", "sandbox", "publicar", "custo", "avaliar"}
    assert _feitos(api, "carla") == set()

    uso = _ok(api.get(V1 + "/financas/uso", headers=como("marina")))
    assert [x["id"] for x in uso["primeiro_publicado"]] == ["marina"] and uso["primeiro_publicado"][0]["minutos"] >= 0
    assert _ok(api.get(V1 + "/auditoria", headers=como("helena")))["cadeia"]["integra"]

    _ok(api.post(V1 + "/demo/reiniciar", headers=como("helena")))
    assert _feitos(api) == set()
    assert _ok(api.get(V1 + "/financas/uso", headers=como("helena")))["primeiro_publicado"] == []


def test_guia_so_abre_nome_conhecido(api):
    assert api.get(V1 + "/guias/AGENTS").status_code == 404

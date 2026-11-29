"""S07: escada de integração, confirmação de risco e a trava do degrau 4 em fluxo de risco alto."""
from app.plugins import degraus
from tests.conftest import como

V1 = "/api/v1"
PI = V1 + "/plugins-internos"
DESCRICAO = "Acme Cofre guarda dossiês de contestação, anexa provas e responde a consultas sobre cada caso aberto pela equipe."


def _ok(r):
    assert r.status_code == 200, r.text
    return r.json()


def test_degrau_padrao_e_sugestao(api):
    por_id = {p["id"]: p["degrau"]["n"] for p in _ok(api.get(V1 + "/plugins", headers=como("marina")))}
    assert por_id["arquivos"] == por_id["sheets"] == 3 and por_id["zendesk"] == 1
    ferr = _ok(api.get(V1 + "/ferramentas", headers=como("marina")))["ferramentas"]
    assert next(f for f in ferr if f["id"] == "consultar_lojista")["degrau"]["n"] == 1
    assert [degraus.sugerir(t) for t in ("tem API aberta", "dispara um webhook", "exporta planilha", "uma tela só")] == [1, 2, 3, 4]


def test_plugin_de_degrau_4_em_processo_de_risco_alto_exige_aprovacao_humana(api):
    corpo = {"ferramenta_mercado": "Acme Cofre", "descricao_publica": DESCRICAO, "finalidade": "Consultar o dossiê antes de decidir.",
             "areas": ["risco"], "classificacao": "restrita", "aceita_aviso_publico": True}
    spec = _ok(api.post(PI + "/rascunho", json=corpo, headers=como("rafael")))["spec"]
    assert spec["degrau"] == 4
    sem = api.post(PI, json={**corpo, "spec": spec}, headers=como("rafael"))
    assert sem.status_code == 422 and "aceita o risco" in sem.json()["detail"]
    pedido = _ok(api.post(PI, json={**corpo, "spec": spec, "confirma_risco": True}, headers=como("rafael")))
    parecer = {"aprovar": True, "parecer": "Uso restrito e acompanhado."}
    _ok(api.post("%s/%s/analista" % (PI, pedido["id"]), json=parecer, headers=como("helena")))
    plugin = _ok(api.post("%s/%s/seguranca" % (PI, pedido["id"]), json=parecer, headers=como("lucas")))["plugin_id"]
    integracao = _ok(api.post("%s/plugins/%s/integrar" % (V1, plugin), headers=como("rafael")))
    _ok(api.post("%s/plugins/pedidos/%s/decisao" % (V1, integracao["pedido"]["id"]), json=parecer, headers=como("lucas")))
    p = _ok(api.get("%s/plugins/%s" % (V1, plugin), headers=como("rafael")))
    assert p["degrau"]["n"] == 4 and p["estado"] == "integrado"
    ferramenta = next(f for f in p["ferramentas"] if f["acao"] == "leitura")

    ler = {"id": "ler", "tipo": "dados", "titulo": "Consultar o dossiê", "ferramenta": ferramenta["id"],
           "entrada": {n: "L1001" for n in ferramenta["obrigatorios"]}}
    fluxo = {"nome": "Dossiê antes da decisão", "objetivo": "Consultar o dossiê de uma contestação.", "area": "risco",
             "campos": [], "blocos": [ler]}
    pid = _ok(api.post(V1 + "/processos", json={"blueprint": fluxo}, headers=como("rafael")))["id"]
    recusado = api.post("%s/processos/%s/publicar" % (V1, pid), headers=como("rafael"))
    assert recusado.status_code == 422 and "aprovação humana" in recusado.json()["detail"]

    com = {**fluxo, "blocos": [{"id": "ok", "tipo": "aprovacao", "titulo": "Alguém confirma"}, {**ler, "depende_de": ["ok"]}]}
    _ok(api.put("%s/processos/%s" % (V1, pid), json={"blueprint": com}, headers=como("rafael")))
    _ok(api.post("%s/processos/%s/publicar" % (V1, pid), headers=como("rafael")))


def test_plugin_interno_de_antes_da_escada_volta_com_o_degrau_sugerido():
    """Um pedido publicado na 8.3 não tem degrau na spec: na partida ele volta pelo que a descrição diz, não como pedido humano."""
    from app.plugins import interno
    from app.plugins.catalogo import PLUGINS
    from app.plugins.modelos import PedidoPluginInterno
    from app.tools.catalogo import CATALOGO
    p = PedidoPluginInterno(id="antigo0001", solicitante="rafael", area="risco", ferramenta_mercado="Acme",
                            descricao_publica="O Acme tem API REST para consultar casos.", finalidade="Consultar casos.",
                            spec={"nome": "Casos antigos", "classificacao": "interna", "areas": ["risco"],
                                  "ferramentas": [{"id": "ler", "nome": "Ler caso", "acao": "leitura"}]},
                            criado_em="2026-10-01T00:00:00", atualizado_em="2026-10-01T00:00:00")
    pid = interno.registrar_plugin(p)
    try:
        assert PLUGINS[pid].degrau == 1
    finally:
        for f in PLUGINS.pop(pid).ferramentas:
            CATALOGO.pop(f.id, None)

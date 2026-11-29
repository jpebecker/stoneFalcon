"""A04, A07, A09 e A10: grava fluxos.json com os fluxogramas, as horas, a nota por versão, a escada e as metas, com o piloto simulado.

Pede ao próprio sistema (num banco temporário, sem chave e sem internet), então o slide e a demo mostram os mesmos números.
Uso (na pasta backend):  uv run --frozen python ../entregaveis/gerador/exportar_fluxos.py
"""
import json
import os
import sys
import tempfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
pasta = tempfile.mkdtemp()
os.environ.update(MODO_SIMULADO="1", STONEFALCON_DB="sqlite:///" + Path(pasta, "fluxos.db").as_posix(),
                  STONEFALCON_VIGIA="0", STONEFALCON_AGENDADOR="0")
os.environ.pop("ANTHROPIC_API_KEY", None)
sys.path.insert(0, str(AQUI.parents[1] / "backend"))

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.observability.decisao import AREAS  # noqa: E402
from app.plugins.degraus import DEGRAUS  # noqa: E402
from app.tools.dados_ficticios import ELEGIVEIS  # noqa: E402

HELENA = {"X-Usuario": "helena"}
saida = {}
with TestClient(app) as api:
    def pedir(metodo, rota):
        r = api.request(metodo, "/api/v1" + rota, headers=HELENA)
        r.raise_for_status()
        return r.json()

    pedir("POST", "/demo/reiniciar")
    pedir("POST", "/demo/piloto")
    for roteiro in ("marina", "carla"):
        res = pedir("GET", "/roteiros/%s/resultado" % roteiro)
        saida[roteiro] = {"processo": res["processo"], "fluxo": res["fluxo"]}
        assert res["fluxo"] and res["fluxo"]["passos"] and res["fluxo"]["blocos"], roteiro
    # A07: o mês de Finanças só nas áreas do piloto, e o fluxograma de maior ganho da tela de decisão
    donos = [x for x in pedir("GET", "/financas/resumo?dias=30")["por_agente"] if x["area"] in AREAS]
    decisao = pedir("GET", "/decisao")
    maior = decisao["fluxo"]
    saida["qualidade"] = decisao["qualidade"]   # a triagem reprovada e corrigida
    saida["degraus"] = [DEGRAUS[n] for n in sorted(DEGRAUS)]
    # as metas com os mesmos nomes e alvos da tela de decisão
    ind = pedir("GET", "/financas/indicadores?dias=30")   # o Painel do print: o que as falas explicam
    saida["painel"] = {"payback": ind["roi"]["projecao_payback_mes"], "roteador_pct": ind["custo_operacional"]["economia_roteador_pct"]}
    saida["decisao"] = {"metas": [{"nome": m["nome"], "alvo": m["alvo"]} for m in decisao["areas"][0]["metas"]]}
    saida["piloto"] = {"horas_liberadas": round(sum(x["horas_liberadas"] for x in donos), 1),
                       "ganho_brl": round(sum(x["ganho_brl"] for x in donos), 2),
                       "elegiveis": sum(ELEGIVEIS[a] for a in AREAS),
                       "processo": maior["titulo"].split(":")[0], "fluxo": maior["fluxo"]}
    assert saida["piloto"]["horas_liberadas"] > 0 and saida["piloto"]["fluxo"]["blocos"], "piloto"

(AQUI / "fluxos.json").write_text(json.dumps(saida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
for k in ("marina", "carla", "piloto"):
    f = saida[k]["fluxo"]
    print(k, f["as_is_min"], "->", f["to_be_min"], "min")

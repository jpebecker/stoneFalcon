"""A04: grava fluxos.json com os fluxogramas AS IS × TO BE que a tela mostra, com o piloto simulado ligado.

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

(AQUI / "fluxos.json").write_text(json.dumps(saida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
for k, v in saida.items():
    f = v["fluxo"]
    print(k, f["as_is_min"], "->", f["to_be_min"], "min")

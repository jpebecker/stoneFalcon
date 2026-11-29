"""As docs não apodrecem caladas (D04, DS03): links e imagens relativos existem, a versão é a mesma no README e no LEIA-ME
e os números do deck citados nas docs batem com a calculadora e com o resumo.json."""
import json
import re
from pathlib import Path
from urllib.parse import unquote

from app.core.versao import VERSAO
from app.finance.calculadora import projetar
from app.finance.premissas import Premissas

RAIZ = Path(__file__).resolve().parents[2]
DOCS = [*RAIZ.glob("*.md"), *RAIZ.glob("docs/**/*.md"), *RAIZ.glob("entregaveis/*.md")]
CODIGO = re.compile(r"```.*?```|`[^`\n]*`", re.S)   # exemplo de código não é link
ALVO = re.compile(r'\]\(<?([^)\s>]+)|(?:src|href|srcset)="([^"]+)"')


def test_links_e_imagens_relativos_existem():
    quebrados, vistos = [], 0
    for doc in DOCS:
        for m in ALVO.finditer(CODIGO.sub("", doc.read_text(encoding="utf-8"))):
            alvo = unquote((m[1] or m[2]).split("#")[0])
            if not alvo or re.match(r"[a-z]+:", alvo):   # âncora na própria página, http:, mailto:
                continue
            vistos += 1
            if not (doc.parent / alvo).exists():
                quebrados.append("%s -> %s" % (doc.relative_to(RAIZ).as_posix(), alvo))
    assert vistos > 50, "o teste deixou de achar os links"
    assert not quebrados, "\n".join(quebrados)


def test_versao_igual_no_readme_e_no_leia_me():
    assert "vers%%C3%%A3o-%s-" % VERSAO in (RAIZ / "README.md").read_text(encoding="utf-8")
    assert "(versão %s)" % VERSAO in (RAIZ / "LEIA-ME.md").read_text(encoding="utf-8")


def _resumo():   # a aba "Resumo para slides" exportada: a fonte dos números do deck
    return json.loads((RAIZ / "entregaveis/gerador/resumo.json").read_text(encoding="utf-8"))["numeros"]


def _secao(doc, titulo):
    return (RAIZ / doc).read_text(encoding="utf-8").split("\n## " + titulo)[1].split("\n## ")[0].replace("**", "")


def test_numeros_do_deck_no_readme_e_no_leia_me_dos_entregaveis():
    n, r = _resumo(), projetar(Premissas())
    assert (n["payback_base"], round(n["vpl_base"]), round(n["tir_base"], 4)) == (r["payback_mes"], round(r["vpl"]), r["tir_anual"])
    mi = lambda v: ("R$ %.2f mi" % (v / 1e6)).replace(".", ",")
    base = ["no mês %d, VPL de %s" % (r["payback_mes"], mi(r["vpl"])), "TIR de %d%% a.a." % round(r["tir_anual"] * 100)]
    pedido = mi(n["piloto_tranche1"])
    for doc, titulo, frase_do_pedido in (
            ("entregaveis/LEIA-ME.md", "Números principais", "O pedido (tranche 1) é de " + pedido),
            ("README.md", "Apresentação ao board", "tranche 1, R$ %s ≈ %s" % (format(round(n["piloto_tranche1"]), ",").replace(",", "."), pedido))):
        texto = _secao(doc, titulo)
        faltam = [f for f in [*base, frase_do_pedido] if f.lower() not in texto.lower()]
        assert not faltam, "%s não bate com a calculadora ou o resumo.json: falta %s" % (doc, faltam)


def test_cascata_do_pedido_soma_a_tranche_1():
    n = _resumo()
    assert abs(n["investimento_inicial"] + n["piloto_conectores"] + n["piloto_operacao"] - n["piloto_tranche1"]) <= 1


def test_telas_do_deck_existem():
    js = (RAIZ / "entregaveis/gerador/gerar_apresentacao.js").read_text(encoding="utf-8")
    telas = re.findall(r'(?:imagem\(s, |path\.join\(TELAS, )"([^"]+\.\w+)"', js)
    assert len(telas) >= 10, "o teste deixou de achar as telas"
    assert not [t for t in telas if not (RAIZ / "entregaveis/telas" / t).exists()]

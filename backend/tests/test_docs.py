"""As docs não apodrecem caladas (D04): links e imagens relativos existem e a versão é a mesma no README e no LEIA-ME."""
import re
from pathlib import Path
from urllib.parse import unquote

from app.core.versao import VERSAO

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

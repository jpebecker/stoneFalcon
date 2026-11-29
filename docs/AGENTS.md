# AGENTS.md — guia para agentes de código e pessoas novas

Como trabalhar neste repositório sem ler a história das versões. Comece pelos três documentos abaixo; este arquivo diz **como ligar, testar e entregar**.

| Documento | Para quê |
|---|---|
| [ARCHITECTURE.md](ARCHITECTURE.md) | Como o StoneFalcon é montado: back, front, extensão, fluxo de execução, acesso, modo simulado. |
| [REQUIREMENTS.md](REQUIREMENTS.md) | O que a plataforma precisa fazer e respeitar: personas, matriz de acesso, requisitos, critérios de todo ticket. |
| [DESIGN.md](DESIGN.md) | Linguagem visual: cores, tipografia, componentes, a roda de personas, acessibilidade e movimento. |

Para quem usa: [GUIA-CRIADOR.md](GUIA-CRIADOR.md) (o “Saiba mais” do Início abre este), [TREINAMENTO.md](TREINAMENTO.md) e [INTEGRACAO.md](INTEGRACAO.md); mudou uma tela citada neles, atualize-os.

Outros: [LEIA-ME.md](../LEIA-ME.md) (visão do produto e uso) e, nesta pasta, os planos de trabalho (um `.md` por plano, com os tickets dentro; o da 8.1 é [PLANO-PROCESSOS-ALERTAS.md](PLANO-PROCESSOS-ALERTAS.md), o da 8.2, [PLANO-FALCAO.md](PLANO-FALCAO.md) e o da 8.3, [PLANO-MENU-ALERTAS-FALCAO.md](PLANO-MENU-ALERTAS-FALCAO.md) e o da 8.3.1, [PLANO-ALERTAS-TRANSBORDO.md](PLANO-ALERTAS-TRANSBORDO.md); o da 8.4, [PLANO-PILOTO-SIMULADO.md](PLANO-PILOTO-SIMULADO.md), seguido de [PLANO-SLIDES-PILOTO.md](PLANO-SLIDES-PILOTO.md)).

> Protótipo acadêmico (UFSC) para o desafio StoneLab. Não é um produto da Stone. Pessoas, áreas e dados são fictícios.

## 1. Mapa do repositório

```
backend/    API FastAPI, runtime de agentes e processos, plugins, auditoria  (Python 3.11+)
frontend/   telas em React + Vite + Tailwind + TypeScript
extensao/   copiloto para Chrome/Edge (Manifest V3, sem lógica de IA)
scripts/    verificações da CI, ajudantes de iniciar.bat / iniciar.sh e gera_falcao.mjs (gera os desenhos do falcão)
docs/       planos de trabalho (um .md por plano; tickets dentro dele)
.github/    esteira de CI
```

## 2. Ligar

- **Uso normal:** `iniciar.bat` (Windows) ou `sh iniciar.sh` (Mac/Linux). Compila as telas, prepara o `.venv` do back e abre `http://localhost:8765`. Variáveis: `STONEFALCON_PORTA`, `STONEFALCON_SEM_NAVEGADOR=1`, `STONEFALCON_SEM_PAUSA=1` (Windows), `STONEFALCON_DEMO_NOVA=1` (refaz a demonstração do zero, com alertas, **apagando** o banco e a trilha de auditoria).
- **Desenvolvimento**, em dois terminais:

```bash
cd backend && uv run uvicorn app.main:app --reload --port 8765
```

```bash
cd frontend && npm install && npm run dev
```

O front (porta 5173) repassa `/api`, `/demo` e `/avatares` ao back; se o back estiver em outra porta, defina `STONEFALCON_API` (ex.: `http://127.0.0.1:8769`) antes de `npm run dev`. Sem `uv`, use um ambiente virtual com `pip install -r backend/requirements.txt` e `python -m uvicorn --app-dir backend app.main:app --port 8765`.
- **Piloto simulado:** com o app ligado, entre como Helena e use “Simular os 3 meses do piloto” (Início ou Decisão do piloto). “Reiniciar a demo” desfaz.
- **Prints da 8.4:** com o app em `localhost:8765`, `capturar_telas.py novas` (em `entregaveis/gerador`, ver [entregaveis/LEIA-ME.md](../entregaveis/LEIA-ME.md)) regrava as telas 22 a 28 em `docs/prints/` e `entregaveis/telas/`. Ele **reinicia a demo**.
- **Um processo só:** não use `--workers`. A trava da auditoria e o cache dos plugins vivem na memória.
- **Modo simulado por padrão:** sem `ANTHROPIC_API_KEY` tudo roda sem chave, custo ou internet. Para modelos reais, copie `backend/.env.exemplo` para `backend/.env`. Para um banco descartável: `STONEFALCON_DB=sqlite:///caminho/teste.db`; para não semear, `STONEFALCON_SEMEAR=0`; para desligar tarefas de fundo, `STONEFALCON_VIGIA=0` e `STONEFALCON_AGENDADOR=0`.

## 3. Testar e verificar

Rode as mesmas checagens da CI, na raiz do repositório. Aqui o back usa `uv` por comodidade; a CI instala com `pip` (`python -m pip install -r backend/requirements.txt pytest httpx`) e roda `python -m pytest -q` dentro de `backend/` com `MODO_SIMULADO=1`. Os testes são os mesmos.

```bash
cd backend && MODO_SIMULADO=1 uv run pytest -q
```

```bash
cd frontend && npm run build
```

```bash
python scripts/verifica_extensao.py
```

```bash
python scripts/verifica_versao.py
```

```bash
python scripts/fumaca_iniciar.py
```

- **Back:** `pytest` em `backend/tests`, em modo simulado, sem chave nem internet (`conftest.py` já força isso). Todo comportamento novo do back ganha teste. `tests/test_docs.py` quebra se um link ou imagem relativa dos `*.md` (raiz, `docs/`, `entregaveis/`) não existir, ou se o README e o LEIA-ME não contarem a versão de `versao.py`; também se os números do pedido e do cenário base no README e em `entregaveis/LEIA-ME.md` não baterem com a calculadora e o `resumo.json`, ou se faltar uma tela usada pelo deck.
- **Front:** não há testes automatizados. Os critérios de tela se cumprem com `npm run build` (checagem de tipos + compilação) **mais** verificação no navegador: suba back e front, exercite os estados da tela (inclusive repouso, ativo e foco quando houver) e junte uma captura de tela ao PR.
- **Extensão:** `scripts/verifica_extensao.py` confere o manifesto e os arquivos citados.
- **Versão:** a fonte única é `backend/app/core/versao.py`; `manifest.json`, `pyproject.toml` e `package.json` repetem o número e `scripts/verifica_versao.py` falha se divergirem. Mudar a versão só quando o plano pedir.
- **Início:** `scripts/fumaca_iniciar.py` sobe `iniciar.sh` (Ubuntu) ou `iniciar.bat` (Windows) e confere `/api/v1/saude`. É o mais lento; rode ao mexer nos scripts de início.

## 4. Fluxo de entrega

1. Um **ticket = um branch = um PR** a partir de `main`. Nome do branch: `v8/NN-nome-curto` ou o prefixo do plano em andamento.
2. O PR leva o número do ticket no título e os critérios de aceite como lista marcável. Marque as caixas no plano em `docs/` à medida que cumpre.
3. A **esteira de CI** (`.github/workflows/ci.yml`) roda em todo PR e em `main`, e precisa estar verde para juntar:

| Job | O que confere |
|---|---|
| `back` | `pytest` em Python 3.11 e 3.14, modo simulado. |
| `front` | `npm ci` e `npm run build` (tipos e compilação), Node 22. |
| `extensao` | Manifesto válido e arquivos citados existem. |
| `versao` | Extensão, API e front contam o mesmo número. |
| `iniciar` | Scripts de início sobem a plataforma no Ubuntu e no Windows. |

4. Commits em português, no imperativo ou descritivo curto, com o número do ticket quando houver (`feat(front): …`, `docs: …`).
5. Fins de linha: `.gitattributes` mantém `*.bat` em CRLF e `*.sh` em LF; não normalize à mão.

## 5. Convenções e proibições

**Faça**

- Interface e documentação em **português do Brasil**, linguagem simples.
- **Dados fictícios**: pessoas, áreas, lojistas, políticas e sistemas. Nada apresentado como produto oficial da Stone, sem logotipo ou marca de terceiros.
- **Acesso decidido pelo back.** Papéis, nível e abas moram em `backend/app/core/identidade.py`. O front só lê `pessoa.abas`; a API confere de novo (`exigir`, `exigir_aba`).
- Ferramentas sempre pelo executor governado (`app/tools/executor.py`); dados pessoais mascarados antes de qualquer modelo e antes da auditoria; evento relevante vai para a trilha (`app/audit`).
- Tudo funciona em **modo simulado**; o que não roda de verdade leva o selo “simulado”.
- **Todo número na interface tem origem:** *medido*, *estimado*, *premissa*, *hipótese* ou *simulado* (componente `Origem`). Dado gerado pelo piloto é *simulado*, nunca *medido*.
- **Regra de alerta nova** (a 6ª foi `qualidade_baixa`): condição e severidade em `observability/`, ação em `observability/tratamento.py`, fecha sozinha, com teste de abrir e de fechar.
- **Gerador do piloto:** `backend/app/seed/piloto.py`, com semente fixa (`SEMENTE`). Passa pelas mesmas funções da tela; se mudar um número, atualize os testes e os documentos que o citam.
- **Recibo de decisão:** mudar o que entra no corpo (`runtime/recibo.py`) exige um `FORMATO` novo, senão os hashes já gravados deixam de conferir.
- Telas que um board lê seguem [DESIGN.md](DESIGN.md) §10.
- Siga os tokens e componentes de [DESIGN.md](DESIGN.md) (`.caixa`, `.botao-pedra`, `.selo`, cores por classe do Tailwind) e trate acessibilidade e movimento reduzido em toda tela nova.

**Não faça**

- **Nada de chave no código**, na extensão ou no Git. `backend/.env` está no `.gitignore`; use só `.env.exemplo` como modelo.
- Não calcule permissão no front, nem duplique a lista de abas.
- Não grave dado real ou pessoal; os dados de demonstração são inventados.
- Não use `--workers` no back nem tarefas que dependam de vários processos.
- Não rode “Reiniciar a demo” contra um banco que importa: **apaga o banco, inclusive a trilha de auditoria**. Desde a 8.3 o mesmo acontece **sozinho ao ligar** quando o banco não tem o selo de versão do seed ou tem um selo antigo (todo banco da 8.2 ou anterior); desde a 8.3.1 também quando o último reinício veio de um **roteiro guiado** (o selo guarda a origem: roteiros começam sem alertas, e sem essa regra os alertas nunca voltariam). Reiniciar o servidor no meio de um roteiro perde o estado dele. Para refazer a demonstração do zero de propósito, ligue com `STONEFALCON_DEMO_NOVA=1` (apaga o banco e a trilha de auditoria; o `iniciar.*` avisa); para ligar sobre um banco que importa, use `STONEFALCON_SEMEAR=0` (veja [ARCHITECTURE.md](ARCHITECTURE.md)).
- Não mude a versão, o contrato da API ou a matriz de acesso sem o ticket pedir; atualize os documentos ([REQUIREMENTS.md](REQUIREMENTS.md), [ARCHITECTURE.md](ARCHITECTURE.md)) quando mudar.
- Não pule a CI nem os hooks.

## 6. Dicas de trabalho

- Procure a regra no módulo certo (tabela em [ARCHITECTURE.md](ARCHITECTURE.md)) antes de criar outra; as rotas em `backend/app/api` só orquestram.
- Para ver uma tela com dados, o back semeia a demonstração na primeira subida (agentes, processos, arquivos e histórico sintético); os seis perfis aparecem na tela de entrada.
- Dependências do back ficam em `backend/requirements.txt` (a CI e `iniciar.*` leem esse arquivo) e `backend/pyproject.toml`; do front, em `frontend/package.json` e `package-lock.json`.

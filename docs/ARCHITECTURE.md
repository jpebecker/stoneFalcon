# StoneFalcon — Arquitetura

Como o StoneFalcon é montado hoje (8.4). Para o que a plataforma precisa fazer, veja [REQUIREMENTS.md](REQUIREMENTS.md); para a linguagem visual, [DESIGN.md](DESIGN.md); para trabalhar no repositório, [AGENTS.md](AGENTS.md).

> Protótipo acadêmico (UFSC) para o desafio StoneLab. Não é um produto da Stone. Pessoas, áreas e dados são fictícios.

## 1. Visão geral

```mermaid
flowchart LR
    subgraph Cliente
        F["Front<br/>React + Vite + Tailwind + React Flow"]
        E["Extensão copiloto<br/>Chrome/Edge MV3"]
        H["Helpdesk e planilha fictícios<br/>/demo/helpdesk · /demo/planilha"]
    end
    subgraph "Back (FastAPI, um processo)"
        API["API /api/v1<br/>app/api"]
        EST["Estúdio<br/>app/studio"]
        RT["Runtime<br/>app/runtime"]
        CIC["Ciclo de vida<br/>app/agents · app/processos"]
        TOOL["Ferramentas governadas<br/>app/tools"]
        PLG["Plugins<br/>app/plugins"]
        GR["Guardrails<br/>app/guardrails"]
        LLM["Modelos<br/>app/llm"]
        OBS["Saúde e alertas<br/>app/observability"]
        FIN["Finanças<br/>app/finance"]
        AUD["Auditoria por hash<br/>app/audit"]
        ROT["Roteiros e rotinas<br/>app/roteiros · app/rotinas"]
    end
    DB[("SQLite<br/>backend/dados")]
    CL["API da Anthropic<br/>(só com chave)"]

    F -->|"X-Usuario"| API
    E -->|"X-Usuario"| API
    H --> E
    API --> EST & CIC & RT & OBS & FIN & ROT & PLG
    RT --> TOOL --> GR
    RT --> LLM
    LLM -. "modo real" .-> CL
    CIC --> AUD
    TOOL --> AUD
    RT --> AUD
    API --> DB
    AUD --> DB
```

- **Um endereço só.** Depois de `npm run build`, o FastAPI serve o front compilado (`frontend/dist`) no mesmo endereço da API (`http://localhost:8765`). Em desenvolvimento, o Vite (porta 5173) repassa `/api`, `/demo` e `/avatares` ao back (`frontend/vite.config.ts`).
- **Um processo só.** A sequência da auditoria é protegida por uma trava em memória e os plugins integrados ficam num cache em memória. Por isso o back roda sem `--workers` (veja [Do protótipo à produção](#do-protótipo-à-produção)).
- **O back é a fonte da verdade.** Quem a pessoa é, o que ela vê e o que ela pode executar é decidido no back. O front e a extensão só leem.

### Visão em blocos

Para quem não é da área técnica: o que a plataforma faz, em cinco blocos.

| Bloco | Quem usa | O que faz | Como protege | Onde se mede | Módulos (`backend/app`) |
|---|---|---|---|---|---|
| **Criar** | Quem conhece a tarefa, sem programar | Descreve o trabalho e monta um agente ou um processo | Só oferece o que o papel da pessoa permite; risco alto passa pela Segurança | Primeiros passos e tempo até o primeiro agente publicado | `studio`, `agents`, `processos`, `observability/onboarding.py` |
| **Executar** | Quem tem a área e o nível | Roda o processo, na plataforma ou na extensão | Dados pessoais viram marcadores; ação sensível espera uma pessoa | Passos, tempo e custo de cada execução | `runtime`, `llm`, `tools`, `guardrails`, `rotinas` |
| **Ligar sistemas** | Criadores, Engenharia e Segurança | Integra plugins e pede o que falta | Catálogo com classificação e áreas; cada degrau de integração tem risco e quem aprova | Saúde de cada sistema | `plugins` (degrau em `plugins/degraus.py`) |
| **Controlar** | Dono, Segurança e CoE | Avisa, pausa, revisa e explica por que a execução decidiu assim | Trilha encadeada por hash e recibo de decisão | Nota de saúde e nota de qualidade | `observability`, `audit`, `runtime/recibo.py` |
| **Decidir** | CoE de IA e áreas | Mostra custo, retorno, adoção e a recomendação do piloto | Todo número diz a origem; orçamento com corte | Custo, ROI, adoção e metas de saída | `finance`, `observability/uso.py`, `observability/decisao.py`, `roteiros` |

## 2. Back (`backend/app`)

Ponto de entrada: `main.py`. No início (`ciclo`), cria as tabelas, sincroniza os plugins gravados no banco e prepara a demonstração (`seed/partida.py`, desligável com `STONEFALCON_SEMEAR=0`): banco vazio é semeado (`seed/demo.py`); banco com o **selo de versão do seed** atual (`seed/selo.py`, tabela `selo_semente`) não é tocado; banco sem selo, com selo antigo ou **semeado por um roteiro guiado** (o selo guarda também a `origem`: `demo` ou o id do roteiro, que começa sem alertas de propósito) volta ao estado inicial da demonstração completa, como o “Reiniciar a demonstração”, com uma linha de log dizendo o motivo; `STONEFALCON_DEMO_NOVA=1` força isso a cada partida. A partida imprime no console uma linha “Demo: …” (criada, mantida ou refeita), que `iniciar.bat` e `iniciar.sh` deixam à vista. O número do seed (`VERSAO_SEMENTE`) sobe sempre que o catálogo ou os cenários de alerta mudam; não é a versão da plataforma. Duas tarefas em segundo plano reavaliam os alertas a cada minuto (`STONEFALCON_VIGIA=0` desliga) e disparam as rotinas vencidas a cada 5 segundos (`STONEFALCON_AGENDADOR=0` desliga).

| Pasta | Responsabilidade |
|---|---|
| `api/` | Rotas HTTP, uma por assunto (agentes, processos, execuções, estúdio, ferramentas, plugins, arquivos, finanças, saúde, balanceador, mapa, rotinas, roteiros, extensão, plataforma, primeiros passos). Só orquestram; a regra mora nos módulos abaixo. |
| `core/` | `identidade.py` (personas, papéis, níveis, abas), `config.py` (ambiente), `db.py` (motor e sessão), `versao.py` (versão única), `relogio.py`. |
| `studio/` | Onboarding guiado: descrição em português → blueprint de agente (modelo ou galeria de padrões). |
| `agents/` | Blueprint do agente, risco e custo estimado, ciclo de vida, versões e diff, governança. |
| `processos/` | Processos de blocos: blueprint, validação, compilação para o runtime, ciclo de vida, conversão de agentes antigos de vários passos. |
| `runtime/` | Motor de execução: camadas do grafo, loop do agente, aprovação humana, retomada, limites, escalada; recibo de decisão. |
| `llm/` | Cliente (real ou simulado), registro de modelos e preços, roteador, balanceador. |
| `tools/` | Catálogo de ferramentas, permissões, executor governado, sistemas fictícios. |
| `plugins/` | Marketplace: definições, integração e pedidos, **Arquivos e Planilhas (real)**, plugins internos criados pelos pedidos, degraus de integração. |
| `guardrails/` | Mascaramento de dados pessoais e detecção de instrução embutida. |
| `audit/` | Trilha de auditoria encadeada por hash. |
| `observability/` | Métricas, nota de saúde, regras de alerta e tratamento, qualidade, uso, primeiros passos, tela de decisão. |
| `finance/` | Premissas, resumo, ROI, calculadora (VPL, TIR, payback). |
| `roteiros/` | Roteiros guiados por persona, valor medido (AS IS × TO BE), Perguntas da Ferramenta, reinício. |
| `rotinas/` | Tarefas agendadas de agentes e processos. |
| `seed/` | Estado inicial da demo, arquivos, histórico sintético e o piloto simulado. |
| `static/` | Fotos das personas (`/avatares`), helpdesk e planilha fictícios. |

### Módulos da 8.4

| Assunto | Onde | Como funciona |
|---|---|---|
| **AS IS e fluxograma** | `roteiros/` (`criadores.py`, `medicao.fluxo`), `processos/blueprint.py` | O AS IS são passos `{id, titulo, quem, sistema, minutos, origem}`; `Bloco.substitui` diz quais passos cada bloco cobre. O front desenha com `FluxoAntesDepois.tsx`. |
| **Linha de base medida** | `roteiros/linha_de_base.py` (tabela `medicao_passo`) | Medição por passo (minutos e amostras). Quando existe, vale no ROI no lugar do declarado. Hoje quem grava é o gerador do piloto; não há tela nem rota. |
| **Recibo de decisão** | `runtime/recibo.py`, `GET /execucoes/{id}/recibo` | Montado do registro da execução e das aprovações da trilha, sem cópia no banco. Só o hash vai para o evento de conclusão. Mudar o que entra no corpo exige um `FORMATO` novo. |
| **Qualidade** | `observability/qualidade.py` (tabela `avaliacao`) | 👍/👎 de quem executou e amostra semanal do dono; nota por versão; alimenta a regra `qualidade_baixa` e a nota de Saúde. |
| **Uso e adoção** | `observability/uso.py`, `GET /financas/uso` | Pessoas ativas por semana ÷ elegíveis (`ELEGIVEIS` em `tools/dados_ficticios.py`). O recorte (empresa, área ou próprio) é decidido no back. |
| **Escada de integração** | `plugins/degraus.py` | Degraus 1 a 5; `agents/ciclo.py` e `processos/tipo.py` barram degrau 4 sem aprovação humana em fluxo de risco alto. |
| **Primeiros passos** | `observability/onboarding.py`, `api/onboarding.py` | Progresso lido da trilha depois da base gravada no selo do seed. `GET /guias/{nome}` serve os guias de `docs/` de uma lista fechada. |
| **Piloto simulado** | `seed/piloto.py`, `POST /demo/piloto` | Semente fixa; histórico marcado `demo`, medição com origem `simulado`; só duas execuções passam pelo runtime, para terem recibo. Só o CoE liga; reiniciar a demo desfaz. |
| **Tela de decisão** | `observability/decisao.py`, `GET /decisao` | Quatro metas de saída por área e recomendação por regra; só a aba `decisao` (CoE). |

### Agente × processo

- **Agente** é um trabalhador: uma única tarefa de IA (ler e raciocinar), reutilizável, com versões e revisão. Um agente novo com mais de um passo é recusado (HTTP 422); agentes antigos de vários passos ainda rodam, em leitura, e podem ser convertidos em processo.
- **Processo** é o fluxo de blocos montado no canvas: `dados`, `agente`, `plugin`, `aprovacao`, `condicao` e `saida`, com dono, versões imutáveis e as mesmas regras de ciclo de vida.
- Os dois passam pela **mesma máquina de ciclo de vida** (`agents/ciclo.py`, classe `Ciclo` parametrizada pelo tipo do dono) e pelo **mesmo runtime**. `processos/compilar.py` traduz os blocos para o grafo de passos que o motor já executa.

### Ciclo de vida

Rascunho → revisão → publicado ⇄ pausado → depreciado. A versão publicada é imutável (editar gera outra em rascunho). Toda versão de risco alto passa pela revisão da Segurança, feita por alguém que não é o autor (quatro olhos). Segurança e CoE podem pausar qualquer agente ou processo na hora; o que foi depreciado não executa mais. Cada transição vai para a auditoria.

## 3. Fluxo de uma execução

Do gatilho à auditoria, para um processo publicado (`POST /api/v1/processos/{id}/executar`):

```mermaid
sequenceDiagram
    participant U as Pessoa (front ou extensão)
    participant A as API
    participant C as Ciclo
    participant R as Runtime
    participant T as Executor de ferramentas
    participant M as Modelo (real ou simulado)
    participant L as Auditoria

    U->>A: executar(entrada) + X-Usuario
    A->>C: checar_execucao (publicado? área? orçamento?)
    C-->>L: execucao_negada (se barrou)
    A->>R: executar(pessoa, blueprint, entrada)
    R->>L: execucao_iniciada
    loop por camada do grafo (passos da mesma camada em paralelo)
        alt passo de ferramenta
            R->>T: executar(conector, entrada)
            T->>T: permissão de quem disparou, esquema, limite por minuto
            T->>T: guardrails na saída (mascara, sinaliza instrução)
            T-->>L: evento da chamada (entrada e saída já mascaradas)
        else passo de agente
            R->>M: loop pensar → agir → observar (modelo do roteador)
            M-->>R: texto e/ou chamadas de ferramenta
        else passo de aprovação
            R-->>U: status aguardando_aprovacao (pausa)
        end
    end
    R->>L: execucao_concluida | escalada | aguardando_aprovacao | falhou
    A-->>U: execução (passos, custo, tokens, resultado)
```

1. **Pré-checagem** (`Ciclo.checar_execucao`): o dono precisa estar publicado, a área da pessoa precisa ter acesso e o orçamento mensal não pode estar estourado. Se barrar, grava `execucao_negada`.
2. **Compilação** (só processo): os blocos viram passos; o agente de cada bloco é resolvido na hora. Se um agente está pausado, depreciado ou sem acesso, o passo nasce bloqueado e o runtime escala com o motivo.
3. **Motor** (`runtime/motor.py`): roda as camadas do grafo em sequência e os passos de uma camada em paralelo. Trava de orçamento por execução (custo e chamadas de modelo), limite de iterações por passo, ferramenta fora das permitidas é recusada. Qualquer falha que o agente não contorna vira **escalada** para um humano, com o motivo registrado.
4. **Passo de ferramenta** (`tools/executor.py`, o único caminho de um agente até um sistema), em ordem fixa: conector existe e está ativo → permissão de **quem disparou** (área e nível) → validação do esquema → limite de chamadas por minuto → falha injetada (demo) → execução → guardrails na saída → auditoria.
5. **Passo de agente**: o roteador escolhe o modelo mais barato que dá conta; o balanceador explica a escolha (“como o agente decidiu”). Dados pessoais chegam ao modelo como marcadores (`[CPF_1]`) e o valor real volta só na tela de quem perguntou.
6. **Aprovação humana**: ação sensível pausa a execução (`aguardando_aprovacao`). `runtime/motor.retomar` continua depois da decisão (`POST /execucoes/{id}/decisao`), registrando `aprovacao_concedida` ou `aprovacao_recusada`.
7. **Fechamento**: grava o resultado na tabela `execucao` (passos, tokens, custo, custo “tudo no modelo forte”, duração) e um evento final na auditoria, que leva o hash do recibo de decisão. Em seguida a API reavalia os alertas.

Rotinas (`rotinas/`) usam o mesmo caminho: o agendador chama a execução em nome de quem agendou, com as mesmas permissões, guardrails e orçamento.

## 4. Acesso por perfil

Há dois eixos separados em `core/identidade.py`:

- **Papéis** dizem o que a pessoa pode *fazer* (`criador`, `curador`, `revisor_seguranca`, `engenharia`, `gestor_ia`, `ai_analyst`, `consulta_colaboradores`; todos têm `usuario`).
- **Nível de acesso** diz até que classificação de *dado* a pessoa toca (`publica < interna < confidencial < restrita`). Uma ferramenta só roda se o nível de quem *disparou* cobre a classificação dela, e a área da pessoa está entre as áreas do conector.

**Onde se decide:** o dicionário `ABAS` em `core/identidade.py` mapeia cada aba aos papéis que a veem (`None` = todos). `abas_permitidas(pessoa)` o lê e vai em `GET /api/v1/eu` e `GET /api/v1/perfis` (campo `abas`). A API usa `exigir_aba` e `exigir` nos mesmos pontos e responde 403.

**Como o front só lê:** `components/MenuLateral.tsx` monta o menu (Início e quatro grupos sanfonados, só apresentação) filtrando por `pessoa.abas`; `Guarda` devolve ao Início quem digita um endereço sem a aba. Nada no front calcula permissão. A extensão também não: lista só os agentes e processos que a API diz que a pessoa pode executar.

**Login simulado:** o front guarda o id da persona em `localStorage` e o envia no cabeçalho `X-Usuario` (`frontend/src/api/cliente.ts`). Em produção, entra o token do SSO.

## 5. Front (`frontend/src`)

- **Pilha:** React 18, React Router 6, TanStack Query, React Flow (canvas dos processos e Mapa de IA), Tailwind 3, Vite 6, TypeScript. Sem testes automatizados: a checagem é `npm run build` (tipos + compilação) e verificação no navegador.
- **Processo compartilhado:** o processo tem `compartilhado_com` (áreas extras); quem recebe vê, executa e vê as execuções (`api/execucoes.py`), mas só a área dona edita. `GET /areas` e `POST /processos/{id}/compartilhar` (que roda as regras de alerta na hora) alimentam o painel “Compartilhar”.
- **Rotas** (em `App.tsx`): sem perfil, mostra `pages/Entrar.tsx` (a roda de personas); com perfil, o menu lateral e as páginas em `pages/` (uma por arquivo). Entrar sempre abre o Início (`/`) da persona.
- **Telas especiais:** `/extensao` é a moldura do painel da extensão (tema escuro, entra com `?perfil=`, só dentro de moldura); `/via-extensao` recebe o passe de uso único para abrir o Estúdio vindo da extensão.
- **Roteiros guiados** (`roteiro/`): `estado.ts` guarda o roteiro em andamento no `localStorage`; `Controle.tsx` (`ProvedorRoteiro`, `BarraRoteiro`) troca de perfil e navega para a tela de cada passo. O conteúdo dos roteiros vem do back (`roteiros/catalogo.py`).
- **Componentes** em `components/`: `RodaPersonas`, `Avatar`, `CanvasProcesso`, `PaletaBlocos`, `Graficos`, `Plugin`, `ArquivosPlugin`, `FluxoAntesDepois`, `PorQue` (aba do recibo), `Avaliar`, `Uso` (aba de Finanças), `Degrau`, `PrimeirosPassos`, `Piloto` e afins; `Icone` (ícones de linha) e `Marca` (rosto do falcão).
- **Falcão** (`components/falcao/`): `Falcao` (corpo animado), `Carregando` e `Vazio` (estados), `Voo.tsx` (`ProvedorFalcao` e `useFalcao`, a camada de voo que envolve toda a `App`). Os desenhos vêm de `quadros.ts`, **gerado** por `scripts/gera_falcao.mjs` (Node puro; também grava `public/icone.svg`, `extensao/icones/rosto.*` e as tiras em `docs/falcao/`); o build não roda o gerador. Regras de uso em [DESIGN.md](DESIGN.md) §8.

## 6. Extensão copiloto (`extensao/`)

Manifest V3 (`manifest.json`), com `fundo.js` (service worker, menu de contexto), `botao.js` (botão flutuante sobre texto selecionado), `painel.html/js/css` (painel lateral) e `opcoes.html/js` (boas-vindas e teste de conexão). **Não tem lógica de IA nem chave:** envia o trecho selecionado a `POST /api/v1/extensao/analisar` (`api/extensao.py`), que sugere processos e agentes pela semelhança e preenche campos detectados; quem executa é a plataforma, com as permissões de quem está logado. “Criar Agente de IA” abre o Estúdio por um passe de uso único (60 s, vale uma vez). O helpdesk fictício (`/demo/helpdesk`) abre o mesmo painel dentro da página, para ensaiar sem instalar a extensão.

## 7. Modo simulado × modelos reais

`core/config.modo_real()` é verdadeiro só com `ANTHROPIC_API_KEY` e sem `MODO_SIMULADO=1`. Sem chave, tudo roda **sem custo e sem internet**.

| | Modo simulado | Modelos reais |
|---|---|---|
| Runtime, permissões, guardrails, auditoria, alertas, custos, ciclo de vida | **reais** (mesmo código) | reais |
| Texto produzido pelos modelos | **exemplo**, determinístico (`runtime/simulacao.py`, `runtime/respostas.py`) | gerado pelo Claude (`llm/cliente.py`, SDK `anthropic`) |
| Tokens e custos | **estimados** com a mesma régua | medidos da resposta |
| Provedores Gemini, GPT, DeepSeek, Grok | simulados | **continuam simulados** (só o Claude roda de verdade) |
| Sistemas externos dos plugins | fictícios | fictícios |
| Plugin Arquivos e Planilhas | **real** (envio, leitura e escrita de CSV e Excel) | real |
| Histórico de execuções | gerado pelo app (marcado `demo`) | idem; execuções novas são reais |

Se o modelo falha no modo real (rede, limite, chave), `STONEFALCON_RESERVA` (padrão ligado) usa a resposta pré-determinada em vez de escalar. O selo “Modo simulado” / “Modelos reais” fica no topo de toda tela.

## 8. Dados, auditoria, alertas e custos

- **Banco:** SQLite em `backend/dados/stonefalcon.db` (variável `STONEFALCON_DB`; em produção, só muda a URL para Postgres). Tabelas: `agente`, `agente_versao`, `processo`, `processo_versao`, `execucao`, `auditoria`, `alerta`, `rotina`, `rotina_execucao`, `conector_estado`, `plugin_integracao`, `plugin_pedido`, `plugin_interno_pedido`, `plugin_arquivo`, `avaliacao`, `medicao_passo`, `selo_semente`. Colunas novas entram por `core/db.acrescentar_colunas`, sem apagar dados de versões anteriores.
- **Auditoria** (`audit/trilha.py`): cada evento guarda o hash SHA-256 do anterior. Alterar ou apagar uma linha quebra a cadeia e `verificar` aponta onde. Os dados entram já mascarados. Cobre criação, modificação, revisão, execução, escalada, aprovação, plugins, rotinas, alertas e depreciação.
- **Alertas** (`observability/alertas.py`): regras da plataforma, sem configuração do criador: falhando, lento, conector fora, conector lento, orçamento (80% atenção, 100% corte), provedor fora e, a 6ª, `qualidade_baixa` (nas últimas 20 avaliações da versão, com pelo menos 5: 30% de 👎 ou mais é atenção, 60% é crítico; a ação é abrir no Estúdio para corrigir). A nota de saúde começa pela taxa de sucesso, desconta 0,4 ponto por ponto de qualidade que falta e perde pontos por alerta aberto (premissas). Valem para **agentes que rodam sozinhos e para processos** publicados ou pausados (`agente_*` e `processo_*`); o alerta de sistema vale uma vez por processo, não por trabalhador. Abrem uma vez, avisam o responsável e fecham sozinhas. **Destinatários** de um alerta de processo: o dono, os criadores de cada área com quem o processo é compartilhado (`destinatarios_do_processo`) e, no alerta de sistema, a Engenharia, sem repetir ninguém; mudar o compartilhamento atualiza os destinatários dos alertas abertos (e a trilha registra `alerta_destinatarios_alterados`); quem sai deixa de contar como leitor e, se tinha assumido o alerta, ele volta a ficar sem dono. **Tratamento** (`observability/tratamento.py`): assumir e devolver com nota, e a ação primária de cada regra (pausar, revisar o orçamento, abrir o sistema em Saúde, restaurar o provedor), que assume o alerta. **Alertas da demo** (`seed/alertas_demo.py`): molda o estado que as regras leem e roda `avaliar`; nunca grava alerta direto. Cada persona ganha um alerta não lido, um lido, um assumido com nota (pelas mesmas funções da tela: `marcar_lido` e `assumir`) e um resolvido (molda, a regra abre, desfaz, a regra fecha), mais o alerta do processo compartilhado.
- **Catálogo da demo** (`seed/catalogo.py`): fonte única persona → trabalhador + processo; lida pelo seed, pelos roteiros, pela medição e pela galeria do Estúdio. O formato antigo (agente de vários passos) existe só como fixture de teste (`backend/tests/legado.py`).
- **Custos** (`finance/`, `llm/precos.py`): custo por execução, agente, processo, área, provedor e modelo; economia do roteador (custo real × “tudo no modelo forte”); orçamento mensal com corte; calculadora de investimento. Preços e dólar vêm de `llm/registro.py` e `core/config.py`, com fonte e data.
- **Reinício da demonstração** (`roteiros/reinicio.py`): volta ao estado inicial, geral ou o de um roteiro. Apaga o banco, inclusive a auditoria; só fica aberto a qualquer perfil enquanto `STONEFALCON_DEMO` não for `0`.

## 9. Scripts, testes e CI

- **Início:** `iniciar.bat` (Windows) e `iniciar.sh` (Mac/Linux) checam Python e porta, compilam o front quando a versão ou o código mudou, criam o `.venv` do back, reinstalam dependências quando o `requirements.txt` mudou e sobem o `uvicorn` (porta padrão 8765). Ajudantes em `scripts/iniciar_ajuda.py`.
- **Falcão:** `node scripts/gera_falcao.mjs` regrava os arquivos do falcão e falha se algum ponto sair do quadro; `python extensao/icones/gerar.py` rasteriza o rosto nos PNGs da extensão.
- **Testes do back:** `pytest` em `backend/tests`, em modo simulado, com banco temporário (`conftest.py`); sem chave nem internet.
- **CI** (`.github/workflows/ci.yml`): `back` (pytest, Python 3.11 e 3.14), `front` (`npm run build`), `extensao` (`scripts/verifica_extensao.py`), `versao` (`scripts/verifica_versao.py`; fonte em `backend/app/core/versao.py`) e `iniciar` (`scripts/fumaca_iniciar.py` no Ubuntu e no Windows).

### Do protótipo à produção

| No protótipo | Em produção |
|---|---|
| Login simulado por personas | SSO (grupos → papéis e nível) |
| Sistemas internos fictícios | Conectores reais (APIs ou webhooks), mesmo contrato |
| Guardrails por expressões regulares | Serviço de prevenção a vazamento (DLP) e classificador de injeção |
| SQLite, um processo | Postgres; sequência da trilha por trava no banco, para vários processos |
| Trilha por hash no próprio banco | Hashes diários publicados em cofre externo (WORM) |
| Alertas no sino da plataforma | Também e-mail, Slack e plantão |

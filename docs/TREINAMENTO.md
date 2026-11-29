# Trilha de treinamento

Leitura de uns 6 minutos. Cinco módulos, em ordem, cada um com um exercício no protótipo. As durações são **estimativas**, ainda sem medição com pessoas.

> Protótipo acadêmico (UFSC) para o desafio StoneLab. Não é um produto da Stone. Pessoas, áreas e dados são fictícios.

| Módulo | Para quem | Duração estimada |
|---|---|---|
| [1. Usar um agente](#1-usar-um-agente) | Todos | 20 min |
| [2. Criar um trabalhador](#2-criar-um-trabalhador) | Quem cria | 40 min |
| [3. Montar um processo](#3-montar-um-processo) | Quem cria | 60 min |
| [4. Governança, qualidade e custo](#4-governança-qualidade-e-custo) | Donos, Segurança e CoE | 45 min |
| [5. Formação de embaixadores](#5-formação-de-embaixadores) | Quem vai apoiar a área | 4 semanas, 1 h por semana |

**Preparar o protótipo:** ligue com `iniciar.bat` ou `sh iniciar.sh` e entre pelo perfil indicado no exercício. **Reiniciar a demo** (no Início da Helena) volta ao estado inicial e apaga o que você fez.

## 1. Usar um agente

**Objetivo:** executar com segurança, conferir o retorno e avaliar.

**Exercício (Marina):**

1. Abra **Processos** e entre em **Resposta a dúvidas de lojistas**.
2. Escolha um lojista, escreva uma pergunta com um CPF inventado e execute.
3. Veja quantos dados foram trocados por marcadores.
4. Abra a execução em **Execuções** e leia a aba **Por quê**.
5. Responda **Este retorno serviu?**

**Concluiu se:** você sabe dizer qual modelo foi usado, por quê e quanto custou.

## 2. Criar um trabalhador

**Objetivo:** montar, testar e publicar um agente de uma tarefa só.

**Exercício (Thiago):** siga os cinco passos do [guia do criador](GUIA-CRIADOR.md).

**Concluiu se:** o cartão **Primeiros passos** mostra 5 de 5.

## 3. Montar um processo

**Objetivo:** juntar dados, agente, decisão humana e ação num fluxo.

**Exercício (Rafael):**

1. Abra **Processos** e entre em **Triagem de chargebacks**.
2. Identifique os blocos: entradas, dados, agente, condição, ação e saída. A ação de reter repasses pede confirmação humana.
3. Execute com o lojista **Eletrônicos Relâmpago** e acompanhe até a pausa que pede confirmação.
4. Confirme ou recuse a ação.
5. Abra a aba **Antes e depois** e aponte o que continua humano e o que é controle novo.
6. Clique em **Novo processo** e monte um fluxo de três blocos. Teste antes de publicar.

**Concluiu se:** você sabe explicar onde o processo para, quem decide e por quê.

## 4. Governança, qualidade e custo

**Objetivo:** perceber um problema, tratar e provar o que aconteceu.

**Exercício (Rafael, Lucas e Helena):**

1. Como **Helena**, no Início, clique em **Reiniciar a demo** e depois em **Simular os 3 meses do piloto**. Os números gerados são *simulados*.
2. Como **Rafael**, em **Saúde**, compare a nota de qualidade da triagem entre a v1 e a v2.
3. Compare os recibos da v1 e da v2 pelos links do topo da tela.
4. Como **Rafael**, no sino, assuma um alerta com uma nota.
5. Como **Lucas**, abra **Auditoria** e confira se a cadeia está íntegra.
6. Como **Helena**, veja **Finanças → Uso** e depois **Decisão do piloto**.

**Concluiu se:** você sabe dizer qual área escalar e que número sustenta a recomendação.

## 5. Formação de embaixadores

**Objetivo:** ter em cada área uma pessoa que ajuda colegas a criar sem perder o controle. É uma proposta de programa; o protótipo não registra a formação.

**Pré-requisito:** módulos 1 a 4.

| Semana | O que fazer | Entrega |
|---|---|---|
| 1 | Listar três tarefas repetitivas da área, com minutos declarados | Lista priorizada |
| 2 | Cronometrar uma amostra da tarefa escolhida e comparar com o declarado | Linha de base anotada fora do protótipo |
| 3 | Criar e publicar o processo com um colega | Processo publicado |
| 4 | Revisar a amostra da semana e apresentar uso, qualidade e custo | Decisão: seguir, corrigir ou parar |

**Regras do embaixador:**

1. Ajuda a criar; não cria no lugar da pessoa.
2. Não promete ganho sem medir.
3. Dado confidencial ou sistema fora do catálogo: segue o [guia de integração](INTEGRACAO.md).
4. Na dúvida sobre risco, chama a Segurança antes de publicar.

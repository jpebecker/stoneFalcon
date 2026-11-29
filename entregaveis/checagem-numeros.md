# Checagem dos números da apresentação

Gerado por `entregaveis/gerador/gerar_apresentacao.js`. Cada número do deck aponta para uma célula da planilha `analise-financeira.xlsx`, para a fonte original, quando é de mercado, ou para `fluxos.json`, quando vem do sistema.

| Slide | Texto no slide | Número | Célula de origem | Calculado em |
|---|---|---|---|---|
| 4 | 88% | Organizações pesquisadas que usam IA (agentes: um dígito em quase toda função) | https://hai.stanford.edu/ai-index/2026-ai-index-report/economy | publicado em 13/04/2026, conferido em 28/11/2026 |
| 4 | 362 | Incidentes de IA documentados | https://hai.stanford.edu/ai-index/2026-ai-index-report | publicado em 13/04/2026, conferido em 28/11/2026 |
| 4 | 40% | Previsão: mais de 40% dos projetos de IA agêntica cancelados até o fim de 2027 | https://www.gartner.com/en/newsroom/press-releases/2025-06-25-gartner-predicts-over-40-percent-of-agentic-ai-projects-will-be-canceled-by-end-of-2027 | publicado em 25/06/2025, conferido em 28/11/2026 |
| 4 | 233 | Incidentes de IA documentados em 2024 | https://hai.stanford.edu/ai-index/2026-ai-index-report | publicado em 13/04/2026, conferido em 28/11/2026 |
| 9 | 10 | Orientação de férias e benefícios: as_is_min | fluxos.json: carla.fluxo.as_is_min | hipótese |
| 9 | 1 | Orientação de férias e benefícios: to_be_min | fluxos.json: carla.fluxo.to_be_min | estimado (agente) + hipótese (conferência humana) |
| 9 | 1 min | Recebe a pergunta | fluxos.json: carla.fluxo.passos.pergunta | hipótese |
| 9 | 3 min | Abre a ficha do colaborador | fluxos.json: carla.fluxo.passos.ficha | hipótese |
| 9 | 4 min | Consulta a política de RH | fluxos.json: carla.fluxo.passos.politica | hipótese |
| 9 | 2 min | Responde | fluxos.json: carla.fluxo.passos.responder | hipótese |
| 9 | 9 | Orientação de férias e benefícios: delta_min | fluxos.json: carla.fluxo.delta_min | estimado (agente) + hipótese (conferência humana) |
| 9 | 90% | Tempo liberado | fluxos.json: carla.fluxo.delta_pct | estimado (agente) + hipótese (conferência humana) |
| 10 | 7,2 | Resposta a dúvidas de lojistas: as_is_min | fluxos.json: marina.fluxo.as_is_min | simulado |
| 10 | 1,4 | Resposta a dúvidas de lojistas: to_be_min | fluxos.json: marina.fluxo.to_be_min | estimado (agente) + hipótese (conferência humana) |
| 10 | 8 | Resposta a dúvidas de lojistas: as_is_declarado_min | fluxos.json: marina.fluxo.as_is_declarado_min | simulado |
| 10 | declarado 1 → 0,9 min | Lê o chamado do lojista | fluxos.json: marina.fluxo.passos.ler | simulado |
| 10 | declarado 1 → 0,9 min | Abre o cadastro no backoffice | fluxos.json: marina.fluxo.passos.cadastro | simulado |
| 10 | declarado 2 → 1,8 min | Procura a política na wiki | fluxos.json: marina.fluxo.passos.politica | simulado |
| 10 | declarado 2 → 1,8 min | Redige a resposta | fluxos.json: marina.fluxo.passos.redigir | simulado |
| 10 | declarado 1 → 0,9 min | Revisa o tom | fluxos.json: marina.fluxo.passos.revisar | simulado |
| 10 | declarado 1 → 0,9 min | Responde | fluxos.json: marina.fluxo.passos.responder | simulado |
| 10 | 5,8 | Resposta a dúvidas de lojistas: delta_min | fluxos.json: marina.fluxo.delta_min | estimado (agente) + hipótese (conferência humana) |
| 10 | 81% | Tempo liberado | fluxos.json: marina.fluxo.delta_pct | estimado (agente) + hipótese (conferência humana) |
| 13 | 43 | Triagem de chargebacks: nota da v1 | fluxos.json: qualidade.versoes | simulado |
| 13 | 87 | Triagem de chargebacks: nota da v2 | fluxos.json: qualidade.versoes | simulado |
| 16 | 23 | Payback projetado pelo Painel | fluxos.json: painel.payback | simulado |
| 16 | mês 21 | Payback do cenário Base (mês) | Resumo para slides!C14 | Cenários!B13 |
| 16 | 38% | Economia do roteador no Painel | fluxos.json: painel.roteador_pct | simulado |
| 16 | 70% | Economia do roteador (mix de agentes da demo) | Resumo para slides!C13 | Tokens!E31 |
| 17 | 147 | Horas liberadas em 30 dias | fluxos.json: piloto.horas_liberadas | simulado |
| 17 | R$ 3,3 mil | Tempo liberado que vira ganho, em 30 dias | fluxos.json: piloto.ganho_brl | simulado |
| 17 | 62 | Pessoas elegíveis no piloto | fluxos.json: piloto.elegiveis | simulado |
| 17 | 6.000 | Colaboradores com acesso | Premissas!D18 | Documento da equipe |
| 17 | 22 | Triagem de chargebacks: as_is_min | fluxos.json: piloto.fluxo.as_is_min | simulado |
| 17 | 4 | Triagem de chargebacks: to_be_min | fluxos.json: piloto.fluxo.to_be_min | medido (agente) + hipótese (conferência humana) |
| 17 | 25 | Triagem de chargebacks: as_is_declarado_min | fluxos.json: piloto.fluxo.as_is_declarado_min | simulado |
| 17 | 50% | Fração do tempo liberado que vira ganho real | Premissas!D28 | Premissa a validar |
| 17 | R$ 45,00 | Custo da hora de trabalho (salário + encargos, média) | Premissas!D27 | Premissa a validar |
| 18 | 3 | Duração do piloto (meses) | Resumo para slides!C32 | Premissas |
| 18 | 2 | Cascata: conectores entregues antes do piloto | Resumo para slides!C49 | Premissas |
| 18 | R$ 690 mil | Investimento inicial (desenvolvimento + implantação + 15%) | Resumo para slides!C5 | Investimento (CAPEX)!D14 |
| 18 | 3 | Cascata: desenvolvedores | Resumo para slides!C44 | Premissas |
| 18 | 1 | Cascata: gerentes de projeto | Resumo para slides!C45 | Premissas |
| 18 | 1 | Cascata: analistas de qualidade | Resumo para slides!C46 | Premissas |
| 18 | 5 | Cascata: meses de desenvolvimento + implantação | Resumo para slides!C47 | Premissas |
| 18 | 15% | Cascata: contingência sobre o desenvolvimento | Resumo para slides!C48 | Premissas |
| 18 | R$ 150 mil | Cascata: conectores antes do piloto | Resumo para slides!C41 | Investimento (CAPEX)!E32 (parcela) |
| 18 | R$ 68,7 mil | Cascata: operação durante o piloto | Resumo para slides!C42 | Investimento (CAPEX)!E32 (parcela) |
| 18 | R$ 22,9 mil | Operação mensal (hospedagem + sustentação) | Resumo para slides!C8 | Operação (OPEX)!C10 |
| 18 | R$ 908,7 mil | Pedido: tranche 1 (plataforma + 2 conectores + piloto) | Resumo para slides!C31 | Investimento (CAPEX)!E32 |
| 18 | R$ 150 mil | Tranche 2: conectores restantes | Resumo para slides!C43 | Investimento (CAPEX)!E33 |
| 18 | 2 | Cascata: conectores da tranche 2 | Resumo para slides!C51 | Premissas |
| 18 | 4 | Cascata: conectores no pacote | Resumo para slides!C50 | Premissas |
| 18 | R$ 0,99 mi | Investimento total | Resumo para slides!C7 | Motor (Base) |
| 18 | R$ 0,91 mi | Pedido: tranche 1 (plataforma + 2 conectores + piloto) | Resumo para slides!C31 | Investimento (CAPEX)!E32 |
| 19 | mês 21 | Payback do cenário Base (mês) | Resumo para slides!C14 | Cenários!B13 |
| 19 | mês 11 | Payback do Otimista (mês) | Resumo para slides!C23 | Cenários!D13 |
| 19 | mês 17 | Payback do Base medido (mês) | Resumo para slides!C18 | Cenários!E13 |
| 19 | R$ 0,77 mi | VPL do cenário Base (36 meses, 12% a.a.) | Resumo para slides!C15 | Cenários!B14 |
| 19 | 57% | TIR anual do cenário Base | Resumo para slides!C16 | Cenários!B15 |
| 19 | 25% | Fração que usa agentes ao fim da rampa | Premissas!D19 | Premissa a validar |
| 19 | 15% | Adoção mínima para se pagar em 36 meses (acumulado ≥ 0) | Resumo para slides!C24 | Cenários!B35 |
| 20 | 3 | Duração do piloto (meses) | Resumo para slides!C32 | Premissas |
| 20 | 2 | Cascata: conectores entregues antes do piloto | Resumo para slides!C49 | Premissas |
| 21 | 9 | mês da decisão | derivado de Resumo para slides!C47, Resumo para slides!C32 | conta simples no slide |
| 22 | R$ 0,91 mi | Pedido: tranche 1 (plataforma + 2 conectores + piloto) | Resumo para slides!C31 | Investimento (CAPEX)!E32 |
| 22 | meta 25%, equilíbrio 15% | Adoção semanal | fluxos.json: decisao.metas (backend observability/decisao.py) | premissa |
| 22 | meta 7 min, equilíbrio 6,9 min | Tarefa à mão, medida | fluxos.json: decisao.metas (backend observability/decisao.py) | premissa |
| 22 | meta até 8% | Escalada para humano | fluxos.json: decisao.metas (backend observability/decisao.py) | premissa |
| 22 | meta zero | Dado pessoal fora dos marcadores | fluxos.json: decisao.metas (backend observability/decisao.py) | premissa |
| 22 | 2 | Cascata: conectores entregues antes do piloto | Resumo para slides!C49 | Premissas |
| 22 | 3 | Duração do piloto (meses) | Resumo para slides!C32 | Premissas |
| 22 | R$ 150 mil | Tranche 2: conectores restantes | Resumo para slides!C43 | Investimento (CAPEX)!E33 |
| 22 | 2 | Cascata: conectores da tranche 2 | Resumo para slides!C51 | Premissas |
| 22 | 5 | Cascata: meses de desenvolvimento + implantação | Resumo para slides!C47 | Premissas |
| 22 | 9 | mês da decisão | derivado de Resumo para slides!C47, Resumo para slides!C32 | conta simples no slide |
| 25 | R$ 690.000 | Desenvolvimento + implantação, com contingência | Premissas!D9 | Documento da equipe |
| 25 | R$ 300.000 | Pacote de módulos de integração (conectores do catálogo) | Premissas!D10 | Documento da equipe |
| 25 | R$ 6.900 | Hospedagem + domínio + n8n (teto da faixa R$ 2,8 a 6,9 mil) | Premissas!D14 | Documento da equipe |
| 25 | R$ 16.000 | Time de sustentação | Premissas!D15 | Documento da equipe |
| 25 | 6.000 pessoas | Colaboradores com acesso | Premissas!D18 | Documento da equipe |
| 25 | 25,0% | Fração que usa agentes ao fim da rampa | Premissas!D19 | Premissa a validar |
| 25 | 12 meses | Meses até atingir a adoção-alvo | Premissas!D20 | Premissa a validar |
| 25 | 1 exec/dia | Execuções de agente por usuário ativo por dia útil | Premissas!D21 | Premissa a validar |
| 25 | 22 dias | Dias úteis por mês | Premissas!D22 | Documento da equipe |
| 25 | 10 min | Tempo da tarefa feita à mão (média) | Premissas!D25 | Premissa a validar |
| 25 | 2 min | Tempo que a pessoa ainda gasta conferindo o resultado | Premissas!D26 | Premissa a validar |
| 25 | R$ 45,00 | Custo da hora de trabalho (salário + encargos, média) | Premissas!D27 | Premissa a validar |
| 25 | 50,0% | Fração do tempo liberado que vira ganho real | Premissas!D28 | Premissa a validar |
| 25 | R$ 0,030 | Custo de tokens por execução de agente | Premissas!D29 | Premissa a validar |
| 25 | 12,0% | Taxa de desconto (custo de capital) | Premissas!D33 | Premissa a validar |
| 25 | R$ 5,52 | Dólar usado no modelo (igual ao protótipo) | Premissas!D43 | Documento da equipe |
| 29 | R$ 5 mil | Δ VPL com custo de tokens +20% | Resumo para slides, tabela do gráfico 3 (Sensibilidade!L) | Sensibilidade |
| 29 | não se paga em 36 meses | Payback do Conservador | Resumo para slides!C21 | Cenários!C13 |
| 29 | −R$ 0,77 mi | VPL do Conservador | Resumo para slides!C20 | Cenários!C14 |
| 29 | R$ 0,24 mi | diferença 36m | derivado de Resumo para slides!C27, Resumo para slides!C28 | conta simples no slide |
| 29 | R$ 0,53 | Copilot Studio: custo por execução | Resumo para slides!C30 | Construir × comprar!C6 |
| 29 | 31× | múltiplo | derivado de Resumo para slides!C30, Resumo para slides!C10 | conta simples no slide |
| 29 | 1,5× | Volume em que construir empata com o Copilot (× o Base) | Resumo para slides!C29 | Construir × comprar!C17 |
| 30 | 5 | Cascata: meses de desenvolvimento + implantação | Resumo para slides!C47 | Premissas |
| 30 | 2 | Cascata: conectores entregues antes do piloto | Resumo para slides!C49 | Premissas |
| 30 | 6 | início do piloto | derivado de Resumo para slides!C47 | conta simples no slide |
| 30 | 8 | fim do piloto | derivado de Resumo para slides!C47, Resumo para slides!C32 | conta simples no slide |
| 30 | 9 | mês da decisão | derivado de Resumo para slides!C47, Resumo para slides!C32 | conta simples no slide |
| 32 | R$ 0,99 mi | Investimento total | Resumo para slides!C7 | Motor (Base) |
| 32 | R$ 690 mil | Investimento inicial (desenvolvimento + implantação + 15%) | Resumo para slides!C5 | Investimento (CAPEX)!D14 |
| 32 | R$ 300 mil | Módulos de integração (4 conectores) | Resumo para slides!C6 | Investimento (CAPEX)!E24 |
| 32 | R$ 22,9 mil | Operação mensal (hospedagem + sustentação) | Resumo para slides!C8 | Operação (OPEX)!C10 |
| 32 | 1% | Tokens no custo total: menor entre os cenários | Resumo para slides!C11 | Cenários (linha 20) |
| 32 | 4% | Tokens no custo total: maior entre os cenários | Resumo para slides!C12 | Cenários (linha 20) |
| 32 | 70% | Economia do roteador (mix de agentes da demo) | Resumo para slides!C13 | Tokens!E31 |
| 32 | R$ 0,017 | Custo de tokens por execução: modelado (agentes da demo) | Resumo para slides!C10 | Tokens!D40 |
| 32 | R$ 0,030 | Custo de tokens por execução: premissa do Base | Resumo para slides!C9 | Premissas |
| 33 | mês 21 | Payback do cenário Base (mês) | Resumo para slides!C14 | Cenários!B13 |
| 33 | R$ 0,77 mi | VPL do cenário Base (36 meses, 12% a.a.) | Resumo para slides!C15 | Cenários!B14 |
| 33 | mês 17 | Payback do Base medido (mês) | Resumo para slides!C18 | Cenários!E13 |
| 33 | R$ 1,41 mi | VPL do Base medido | Resumo para slides!C19 | Cenários!E14 |
| 33 | mês 11 | Payback do Otimista (mês) | Resumo para slides!C23 | Cenários!D13 |
| 33 | R$ 4,22 mi | VPL do Otimista | Resumo para slides!C22 | Cenários!D14 |
| 33 | não se paga em 36 meses | Payback do Conservador | Resumo para slides!C21 | Cenários!C13 |
| 33 | −R$ 0,77 mi | VPL do Conservador | Resumo para slides!C20 | Cenários!C14 |

Os 5 indicadores aparecem no slide 16 com os nomes exatos dos critérios: Tempo de execução, Custo operacional, Produtividade, Taxa de erros e ROI.

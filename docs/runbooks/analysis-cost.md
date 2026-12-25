# Contribuição mensal por empresa

Uso interno com acesso autorizado ao banco. Na raiz, após compilar o pacote de banco e configurar DATABASE_URL no ambiente seguro, execute:

```powershell
node packages/database/scripts/analysis-cost-cli.mjs UUID_DA_EMPRESA 2026-12
```

ANALYSIS_RATES_BRL recebe uma lista JSON de tarifas efetivas em reais por milhão de tokens de entrada e saída. Exemplo fictício para testes:

```json
[{"provider":"demo","model":"example","input":"2.50","output":"10"}]
```

Informe NET_RECEIPTS_BRL e OTHER_VARIABLE_BRL juntos para estimar a contribuição. Use os recebimentos líquidos do mês e os demais custos variáveis da mesma empresa, incluindo mensageria, suporte e infraestrutura atribuível. Desconte taxas apenas uma vez. Não inclua novamente a análise calculada. Valores decimais com ponto.

O período é o mês UTC do uso registrado. Aplique tarifas médias efetivas do período, considerando câmbio, descontos e cache. O relatório só cobre análises persistidas em ai.tokens com origem AIAnalysis. Falhas cobradas, chamadas duplicadas antes da persistência, geração de sugestões e outros produtos exigem conciliação com a fatura. Regras locais têm custo externo zero, mas consomem infraestrutura. Ausência de registros ou preço desconhecido impede o total. A contribuição estimada ainda não inclui custos fixos. Não publique o relatório nem dados financeiros no Git. Em caso de medição incompleta, todas as análises do mesmo provedor e modelo ficam fora do cálculo e entram em unpricedAnalyses.

# Vitracy | Decisão de lançamento

Recomendo um piloto assistido do Essencial com empresas que já recebem pedidos de orçamento pelo WhatsApp. O comprador precisa ver quais propostas ficaram sem resposta, quem vai agir e quanto voltou em margem. Manter preços durante o piloto. Suspender oferta em escala de voz e processamento pago até medir consumo e limitar reanálises.

## Economia mensal em reais

| Plano ou carteira | Receita | Regras locais | 2 análises pagas | 6 análises pagas |
|---|---:|---:|---:|---:|
| Essencial | 397,00 | 287,15 | 258,99 | 202,67 |
| Crescimento | 897,00 | 602,15 | 461,35 | 179,75 |
| Escala | 1.797,00 | 1.057,15 | 634,75 | -210,05 |
| Jarvis | 3.497,00 | 1.772,15 | 927,35 | -762,25 |
| 10 clientes | 6.870,00 | 4.086,50 | 3.072,74 | 1.045,22 |
| 100 clientes | 68.700,00 | 45.365,00 | 35.227,40 | 14.952,20 |

Cada linha de plano mostra a contribuição de uma conta antes do custo fixo. As carteiras descontam R$ 500 de infraestrutura compartilhada por mês e usam 60% Essencial, 30% Crescimento e 10% Escala. Todos consomem a franquia inteira de 2, 10, 30 ou 60 mil conversas, respectivamente por plano na ordem da tabela. O custo fixo constante em 100 contas é otimista. Os saldos excluem tributos, folha, aquisição, estornos e custos não previstos. Não representam lucro líquido.

Hipóteses para substituir por faturas do piloto

- Pagamentos a 5% da receita e suporte a R$ 50 por conta. Validar taxa e prazo no contrato do Mercado Pago.
- Reserva de comunicação a R$ 0,02 por conversa e voz a R$ 1/minuto por 300 minutos no Jarvis. [Twilio](https://www.twilio.com/pt-br/whatsapp/pricing) ilustra como mensagens e modelos podem ser cobrados separadamente. Recalcular pelo canal contratado, país, categoria e mensagens efetivas. Incluir transcrição e síntese na cotação de voz.
- O worker principal usa regras locais. Para simular [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini?site_locale=en), cada chamada custa (2.000 × US$ 0,40 + 300 × US$ 1,60) / 1 milhão × R$ 5,50 = R$ 0,00704. Câmbio e tokens são premissas. Multiplicar por chamadas médias por conversa e conversas mensais. Históricos extensos podem custar mais.
- Escala perde R$ 210,05 e Jarvis perde R$ 762,25 por conta com seis chamadas por conversa. Antes de ativar IA paga, limitar orçamento por organização com reserva atômica antes da chamada, deduplicar eventos, resumir históricos e voltar a regras locais ao esgotar o orçamento. Medir custo por conta diariamente e alertar a 80% da verba. A contagem mensal implementada serve para medição e sozinha não impede gastos.

## Preço e conversão

[RD Station CRM](https://www.rdstation.com/planos/crm/) apresenta entrada gratuita e planos por usuário, incluindo Pro a R$ 131. [Agendor](https://www.agendor.com.br/planos-precos/crm) apresenta Pro a R$ 59 e Performance a R$ 83 por usuário. Confirmar condições e periodicidade ao comparar propostas. Três usuários no RD Pro somam R$ 393. O Essencial custa R$ 397 mesmo com uma única pessoa. Os produtos têm escopos diferentes. Priorizar times de três pessoas e demonstrar o retorno em oportunidades recuperadas. Duas vendas adicionais com R$ 200 de margem cada cobrem a mensalidade por apenas R$ 3.

1. Recrutar dez empresas do mesmo segmento por convite. Registrar volume e propostas sem retorno antes do piloto. Demonstrar uma conversa fictícia antes de solicitar acesso ao WhatsApp.
2. Medir visita, demonstração, convite aceito, canal conectado, primeira sugestão aprovada, venda confirmada, pagamento e renovação. Usar identificadores internos e eventos sem conteúdo de mensagens.
3. Testar 14 dias assistidos após conexão, sem anunciar teste automático. Metas iniciais propostas de 7 ativações, 5 primeiras ações em até 24 horas e 3 pagantes. Registrar motivos de desistência. Amostra exploratória, sem previsão de conversão.
4. Confirmar vendas com o cliente e comparar com a linha de base. Medir custo de aquisição por pagante e meses para recuperar esse custo pela contribuição real. Rever franquias após a primeira renovação.

## Verificações e pendências

- Corrigidos erro de renderização em cobrança, leitura de uso autenticada e contagem por conversa distinta por organização no mês UTC. Validar com dados reais virada de mês, concorrência, reprocessamento e desempenho da consulta agrupada.
- Acesso por link para membros ativos via [Resend](https://resend.com/docs/api-reference/emails/send-email). Configurar RESEND_API_KEY, VITRACY_MAIL_FROM com domínio verificado e VITRACY_WEB_ORIGIN em HTTPS. Testar entrega e uso único em homologação. Monitorar falhas sem registrar links. O intervalo de reenvio não substitui limite distribuído por IP e conta.
- Central de agentes restrita a desenvolvimento com VITRACY_LOCAL_BOARD=true. Usar somente em loopback. Manter desligada em ambientes compartilhados.
- Revisados página comercial, demonstração identificada, chamadas para ação e espaçamento móvel. Em 360 e 1366 px, 14 rotas públicas e entradas de painel retornaram HTTP 200 sem excesso horizontal no documento. Busca de ajuda conferida. Testes sem sessão real.
- Passaram TypeScript web/API, ESLint web e módulos de API revisados, 89 testes web e 17 testes selecionados da API. Entrega de e-mail simulada. Ainda validar build de produção, fluxo autenticado de ponta a ponta, isolamento com duas empresas, restauração de backup, Meta, assinatura, cancelamento e webhooks do Mercado Pago em homologação. Validar termos, privacidade, retenção e canal de suporte antes de captar dados reais.

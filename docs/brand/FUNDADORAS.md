# Vitracy | Manual de lançamento em Pernambuco

Versão comercial 2 · Para revisão do fundador, contador e advogado. Substitui os preços e as simulações do relatório inicial para novas ofertas. Não altera contratos anteriores.

## Antes de vender

1. Solicitar duas propostas de contabilidade com abertura, mensalidade, folha, pró-labore, notas e obrigações incluídas. Informar que haverá licenciamento de software próprio por assinatura, implantação e possíveis serviços personalizados. Simular faturamento mensal de R$ 5 mil, 20 mil e 50 mil. Pedir por escrito CNAEs, enquadramento, tributos, retenções, prazos de opção e custo total. Comparar a [limitada com sócio único](https://www.gov.br/empresas-e-negocios/pt-br/drei/legislacao/instrucoes-normativas/arquivos-instrucoes-normativas-em-vigor/anexo-iv-limitada_compilada.pdf) com as alternativas. Não presumir elegibilidade ao MEI.
2. Conferir viabilidade do endereço real em Camaragibe, inclusive uso residencial, autorização do proprietário e exposição pública do endereço. Comparar Recife se houver sede autorizada, incluindo aluguel, taxas, licenças e deslocamentos. Não assinar locação antes da consulta. Ver [JUCEPE](https://redesim.jucepe.pe.gov.br/regin.pe/help/viab/solicitante_FmatrizE.html) e [inscrição no CNPJ](https://www.gov.br/pt-br/servicos/inscrever-no-cnpj).
3. Com contador, definir razão social, capital que será integralizado, administração e ato constitutivo. Confirmar registro, CNPJ, inscrição municipal, licenciamento ou dispensa, regime tributário e habilitação da NFS-e. Separar conta PJ e dinheiro pessoal. Validar emissão e cancelamento de nota com contador. A minuta comercial não constitui a empresa.
4. Verificar Vitracy e grafias próximas no [INPI](https://www.gov.br/inpi/pt-br/servicos/marcas/guia-basico/guia-basico) e domínio no [Registro.br](https://registro.br/). Não presumir disponibilidade. Usar uma caixa com aliases contato, suporte, financeiro e privacidade. Ativar autenticação em dois fatores e configurar remetente do Resend, SPF, DKIM e DMARC.
5. Revisar juridicamente piloto, contrato de assinatura, termos e anexo de dados antes de conectar WhatsApp real. Mapear os papéis conforme cada finalidade, retenção, exclusão, exportação, acesso interno, fornecedores, transferências e incidente. Consultar [guia da ANPD](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia_agentes_de_tratamento_e_encarregado___defeso_eleitoral.pdf). Até lá, demonstrar com dados fictícios.

## Oferta mensal

| Plano | Preço | Fundadora meses 1–6 | Conversas | Pessoas | Números |
|---|---:|---:|---:|---:|---:|
| Essencial | R$ 197 | R$ 157,60 | 500 | 2 | 1 |
| Profissional | R$ 397 | R$ 317,60 | 1.500 | 5 | 2 |
| Business | R$ 797 | R$ 637,60 | 4.000 | 12 | 4 |

O piloto por convite começa na primeira conexão acordada, conta o dia inicial e termina às 23h59 de Brasília no último dia. Inclui recursos do Profissional com até 250 conversas no período inteiro, três usuários e um número, sem cartão nem renovação automática. Regular por 14 dias ou 21 dias para fundadoras. Franquia paga por conversa distinta analisada no mês UTC. Reanálises custam dinheiro mesmo sem consumir outra unidade comercial.

Fundadoras recebem implantação assistida, canal direto com o fundador, convites para avaliar novidades e 20% de desconto na base por seis mensalidades consecutivas. A sétima volta ao preço cheio informado antes do aceite. Sem cumular ofertas. Sem obrigação de depoimento. Jarvis é adicional futuro sugerido de R$ 197 por 30 minutos ou R$ 397 por 90. Chatbot, anual com 15% e pacotes adicionais são hipóteses comerciais, fora do checkout atual.

## Registro privado e roteiro comercial

- Manter fora do Git planilha restrita com vaga de 01 a 30, CNPJ da cliente, responsável interno, data de aprovação, versão da proposta, aceite do piloto, conexão, vencimento, conversas usadas, decisão, aceite pago, seis ciclos, retorno ao preço integral, cancelamento e eliminação. Uma vaga por CNPJ aprovado, sem reutilização automática. Conferir duplicidades antes de emitir. Encerrar a campanha e atualizar o site na vaga 30.
- Convite sugerido — “Como sua equipe acompanha orçamentos sem resposta? A Vitracy ajuda a organizar esses retornos. Estamos selecionando 30 empresas para um piloto assistido de 21 dias, sem cartão, com até 250 conversas. Posso mostrar uma demonstração com dados fictícios?”
- Dia 1 registrar linha de base e conectar após aceite. Dia 3 revisar sugestões com um vendedor. Dia 7 mostrar oportunidades. Dois dias antes do fim enviar resumo e oferta. No fim encerrar análises, oferecer exportação e só cobrar após aceite específico. Registrar motivos de recusa. No mês 5 lembrar o preço do mês 7.
- Gerar HTML local após compilar packages/contracts com TypeScript. Na raiz executar `node tools/minuta.mjs "C:/Dev/Minha-Minuta.html"` com nome novo. Abrir no navegador, selecionar modalidade e plano, preencher e imprimir em PDF em pasta privada. A minuta não valida CNPJ, reserva vagas, registra aceite ou assina. Guardar versão revisada e evidência de assinatura em sistema privado.

## Liberação técnica e financeira

1. Aplicar migração 20261223160000_vitracy_catalog_v2 em homologação com backup. Conferir registros anteriores e novas franquias. Criar três planos mensais BRL no Mercado Pago e configurar MERCADOPAGO_PLAN_IDS_JSON com IDs distintos para essential_v2, professional_v2 e business_v2. Não reutilizar IDs antigos. Conferir valores no provedor.
2. Antes de liberar o piloto implementar controle de vagas, ativação, bloqueio após 250 conversas ou vencimento e trilha de aceite. Antes de vender com desconto validar seis ciclos e transição no provedor. O checkout comum cobra preço integral. Não encaminhar fundadoras para ele. Validar cancelamento, reembolso, webhook duplicado, falha de pagamento e NFS-e.
3. Medir a margem por conta. Hipóteses de 5% para pagamento, reserva tributária de 10%, IA de R$ 0,03 por conversa e suporte de R$ 25/40/60. A contribuição com franquia cheia é R$ 127,45 / 252,45 / 497,45. Durante o desconto cai para R$ 93,96 / 184,96 / 361,96. Não inclui estrutura, aquisição, implantação ou folha. A meta de 60% não se sustenta durante o desconto. Reavaliar após dez pilotos. Reservar R$ 300 para 30 pilotos a R$ 10 de custo técnico estimado cada, além de horas humanas e tarifas externas.
4. Reconciliação mensal — pagamentos recebidos menos tarifas, impostos reais, IA, comunicação, atendimento e estornos. Separar gastos fixos e pró-labore. Medir tempo até a primeira ação, custo de aquisição, conversão, cancelamento e renovação após o desconto.

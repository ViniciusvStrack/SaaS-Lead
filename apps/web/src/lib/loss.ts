export const lossReasons = {
  PRICE: ["Preço", "Confira se a proposta explica o valor e as condições antes de oferecer desconto."],
  TIMING: ["Momento inadequado", "Combine a data de retorno com o cliente antes de retomar o contato."],
  COMPETITOR: ["Escolheu outra empresa", "Pergunte qual critério pesou na decisão e revise a proposta."],
  DELAY: ["Demora no atendimento", "Revise os retornos vencidos e redistribua a fila no horário de pico."],
  FIT: ["Produto incompatível", "Confirme os requisitos do cliente antes de preparar o orçamento."],
  NO_REPLY: ["Sem resposta", "Revise a última pergunta e respeite os pedidos para encerrar o contato."]
} as const;
export function isLossReason(value:unknown):value is keyof typeof lossReasons {
  return typeof value==="string" && Object.prototype.hasOwnProperty.call(lossReasons,value);
}

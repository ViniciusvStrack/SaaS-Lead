export function requestsStop(body:string) {
  const text = body.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase()
    .replace(/[.,!;:]+/g," ").replace(/\s+/g," ").trim()
    .replace(/^por favor /,"").replace(/ por favor$/,"");
  return /^(stop|sair|descadastrar|cancelar inscricao|remova meu numero|me tire da lista|pare de (me )?(enviar|mandar) mensagens|nao (me )?(mande|envie) mais mensagens|nao me (ligue|chame|contate|mande mensagem) mais|nao quero (mais receber|receber mais) (mensagens|ofertas|promocoes))$/.test(text);
}

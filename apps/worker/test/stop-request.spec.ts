import {it,expect} from "vitest";
import {requestsStop} from "../src/processors/stop-request.js";
it.each([" STOP! ","Sair","Por favor, não me mande mais mensagens.","Não quero mais receber promoções","Me tire da lista, por favor"])("honors %s",text=>expect(requestsStop(text)).toBe(true));
it.each(["sair de casa","Quero cancelar meu pedido","Como faço para sair?","Se eu enviar STOP vou perder a oferta?","Não quero sair","Não me ligue mais cedo"])("avoids ambiguous %s",text=>expect(requestsStop(text)).toBe(false));

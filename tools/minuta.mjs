import { COMMERCIAL_PLANS } from "../packages/contracts/dist/index.js";
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

const fields = [
  ["prestadora","Razão social da prestadora"], ["registro","CNPJ da prestadora"],
  ["sede","Endereço completo da prestadora"], ["titular","Representante da prestadora"],
  ["suporte","E-mail de suporte e cancelamento"], ["dados","Canal de privacidade"],
  ["empresa","Razão social da contratante"], ["cnpj","CNPJ da contratante"],
  ["endereco","Endereço completo da contratante"], ["responsavel","Representante da contratante"],
  ["email","E-mail da contratante"], ["inicio","Data da conexão do WhatsApp","date"],
  ["vaga","Nº de aprovação de fundadora (1 a 30)","number"],
  ["anexo","Referência do anexo de dados e segurança"], ["prazo","Prazo de exportação e eliminação acordado"]
];
const html = `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>Vitracy | Minuta comercial</title>
<style>
*{box-sizing:border-box}body{font:16px/1.5 system-ui;color:#132940;background:#edf4f5;margin:auto;max-width:920px;padding:3%}
section,article{padding:5%;background:white;border-radius:18px;margin-bottom:24px}strong,h2{color:#006658}h1{line-height:1.12}
form{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:12px}
input,select,button{font:inherit;width:100%;padding:9px;border:1px solid #7994a0;border-radius:7px;background:white}
button{background:#006658;color:white;cursor:pointer;margin-top:18px}label{font-size:14px}p{overflow-wrap:anywhere}header{font-weight:bold;letter-spacing:2px}h2{font-size:1.1em;break-after:avoid}
@page{size:A4;margin:18mm}@media print{section{display:none}body,article{background:white;padding:0;margin:0;font-size:10pt}p,footer{break-inside:avoid}}
</style>
<section><strong>VITRACY / COMERCIAL</strong><h1>Preparar minuta</h1>
<p>Preencha localmente. Nada é enviado ao servidor. A impressão pode incluir dados pessoais. Salve em pasta privada fora do projeto e desative cabeçalhos do navegador. Não há assinatura nem cobrança nesta página.</p>
<form autocomplete="off">
<label>Plano mensal<select name="plano">${COMMERCIAL_PLANS.map(p=>'<option value="'+p.code+'">'+p.displayName+' · R$ '+p.priceBrl+'</option>').join('')}</select></label>
<label>Modalidade<select name="piloto"><option value="normal">Piloto regular</option><option value="fundadora">Fundadora aprovada</option></select></label>
${fields.map(([name,label,type])=>'<label>'+label+'<input maxlength="180" name="'+name+'" type="'+(type||'text')+'" '+(name==='vaga'?'min="1" max="30"':'')+'></label>').join('')}
</form><button type="button">Imprimir minuta ou salvar em PDF</button></section>
<article><header>VITRACY · MINUTA B2B / V2</header>
<h1>Piloto e proposta de assinatura de software</h1>
<strong>Para revisão jurídica · Sem valor de aceite ou autorização de débito</strong>
<p id="partes"></p>
<h2>1. Objeto e limites</h2>
<p id="objeto"></p>
<p>O serviço organiza conversas comerciais e sugere próximos passos. A contratante revisa as recomendações antes de agir. Não há garantia de venda. Uma conversa equivale a um identificador distinto analisado por empresa no mês UTC. Excedentes exigem nova autorização. Jarvis, chatbot e tarifas da Meta ficam fora da mensalidade. A contratante paga as tarifas de seu canal diretamente ao provedor.</p>
<h2>2. Piloto assistido</h2><p id="teste"></p>
<p>Sem cartão. Ao atingir o limite, cessam as novas análises gratuitas. Ao final, o acesso ao piloto termina sem conversão automática. A empresa fundadora recebe implantação assistida, contato direto e convites para avaliar novidades. Feedback é voluntário. Uso publicitário de nome, marca ou resultados depende de autorização separada.</p>
<h2>3. Contratação e encerramento</h2><p id="valor"></p>
<p>A assinatura depende de aceite posterior e autorização expressa de pagamento. Após o aceite, a renovação é mensal até cancelamento pelo canal de suporte. Confirmar recebimento e interromper a próxima renovação, mantendo o período pago e respeitando os direitos legais. Alterações comerciais exigem comunicação e aceite prévios.</p>
<h2>4. Confidencialidade e dados</h2>
<p>As partes restringirão o acesso a pessoas autorizadas. A contratante define as finalidades e a base legal do atendimento e informa seus contatos. Ao tratar conversas sob instrução documentada, a prestadora atua como operadora. Para faturamento próprio, responde pelas finalidades que determinar. Não utilizar conversas para treinar modelos sem instrumento específico e base legal adequada.</p>
<p id="privacidade"></p>
<p>Antes da conexão real, detalhar no anexo categorias de dados, fornecedores, transferências internacionais, segurança, prazos de incidentes, atendimento a titulares, exportação, backups e descarte. Comunicar incidentes à contratante sem demora injustificada. Preservar retenções legalmente exigidas.</p>
<h2>5. Operação e revisão</h2>
<p id="contato"></p>
<p>A contratante administra acessos e permissões do WhatsApp. A prestadora presta suporte à plataforma e informa indisponibilidades relevantes. Dependências externas podem interromper integrações. Revisar níveis de serviço, responsabilidade, rescisão, foro e anexo antes de emitir versão para assinatura.</p>
<footer>Representantes para conferência · Data ____/____/________<br><br>Prestadora ____________________ &nbsp; Contratante ____________________</footer></article>
<script>
const plans=${JSON.stringify(COMMERCIAL_PLANS).replaceAll('<','\\u003c')};
const form=document.forms[0];
function render(){
const get=k=>form.elements.namedItem(k).value.trim()||'[pendente]';
const show=(id,s)=>document.getElementById(id).textContent=s;
const p=plans.find(v=>v.code===get('plano')), e=p.entitlements, founder=get('piloto')==='fundadora';
form.elements.vaga.disabled=!founder;
const days=founder?21:14, date=new Date(get('inicio')+'T00:00:00Z');
const fmt=()=>isNaN(+date)?'[pendente]':date.toLocaleDateString('pt-BR',{timeZone:'UTC'});
const start=fmt();date.setUTCDate(date.getUTCDate()+days-1);
const brl=n=>n.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
show('partes','Prestadora — '+get('prestadora')+', CNPJ '+get('registro')+', sede em '+get('sede')+', representada por '+get('titular')+'. Contratante — '+get('empresa')+', CNPJ '+get('cnpj')+', sede em '+get('endereco')+', representada por '+get('responsavel')+' ('+get('email')+').');
show('objeto',p.displayName+' · '+e['messages.analyze']+' conversas mensais, '+e['users.seat']+' usuários e '+e['whatsapp.number']+' conexão(ões) WhatsApp.');
show('teste',(founder?'Fundadora nº '+get('vaga')+' de 30, sujeita à confirmação no registro de vagas. ':'Piloto regular. ')+days+' dias corridos desde a conexão, de '+start+' até '+fmt()+' inclusive, horário de Brasília. Recursos do Profissional, até 250 conversas no piloto, 3 usuários e 1 número.');
show('valor',(founder?'20% de desconto na base por seis mensalidades de '+brl(p.priceBrl*0.8)+'. A partir da sétima, ':'Mensalidade de ')+brl(p.priceBrl)+'. Desconto não cumulativo e sem incidência em adicionais.');
show('privacidade','Anexo de tratamento — '+get('anexo')+'. Exportação e eliminação — '+get('prazo')+'. Privacidade — '+get('dados')+'.');
show('contato','Suporte e cancelamentos — '+get('suporte')+'.');
}
form.oninput=render;form.onchange=render;form.onsubmit=e=>e.preventDefault();
document.querySelector('button').onclick=()=>{if(form.reportValidity()){render();window.print()}};
render();
</script></html>`;
writeFileSync(resolve(process.argv[2] || "minuta-vitracy.html"),html,{flag:"wx"});

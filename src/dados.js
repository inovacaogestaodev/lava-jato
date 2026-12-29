/* ---------- utilidades ---------- */
const $=id=>document.getElementById(id);
const r2=v=>Math.round((+v||0)*100)/100;
const R=v=>(v<-.004?'− ':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=v=>typeof v==='number'?v:parseFloat(String(v??'').replace(/[^\d,.-]/g,'').replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.'))||0;
const inp=v=>v||v===0?String(r2(v)).replace('.',','):'';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic=(n,st='')=>`<svg class="i" style="${st}"><use href="#i-${n}"/></svg>`;
const DIA=864e5,p2=n=>String(n).padStart(2,'0');
const ymd=t=>{const d=new Date(t);return`${d.getFullYear()}-${p2(d.getMonth()+1)}-${p2(d.getDate())}`};
const deYmd=(s,h='00:00')=>new Date(s+'T'+h).getTime();
const maisDias=(t,n)=>{const d=new Date(t);d.setDate(d.getDate()+n);return d.getTime()};
const hora=t=>new Date(t).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
const dia=t=>new Date(t).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
const hoje0=()=>deYmd(ymd(Date.now()));
const ehHoje=t=>ymd(t)===ymd(Date.now());
const uid=()=>'x'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const dur=min=>{min=Math.max(0,Math.round(min));return min<60?`${min} min`:min<1440?`${Math.floor(min/60)}h${p2(min%60)}`:`${Math.floor(min/1440)} d`};
const soma=(l,f)=>r2(l.reduce((s,x)=>s+(+f(x)||0),0));
const limpaPlaca=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,7);
const vePlaca=s=>s&&s.length===7?s.slice(0,3)+(/\d/.test(s[4])?'-':'')+s.slice(3):s||'';

/* ---------- constantes ---------- */
const ETAPAS0=[['agendado','Agendado','#8494a7'],['fila','Na fila','#b98a4a'],['lavando','Lavando','#0B6FB3'],['secagem','Secagem','#e08a1e'],['acabamento','Acabamento','#6d5bd0'],['pronto','Pronto','#18a5b6'],['entregue','Entregue','#4CAF50']];
let ETAPAS=ETAPAS0;
/* nomes e etapas ligadas ficam em Ajustes */
function montaEtapas(){const n=D.emp.nomes||{},off=D.emp.off||[];ETAPAS=ETAPAS0.filter(e=>!off.includes(e[0])).map(([k,x,c])=>[k,n[k]||x,c])}
const EI=e=>ETAPAS.findIndex(x=>x[0]===e);
const VERBO={fila:'Chegou',lavando:'Lavar',secagem:'Secar',acabamento:'Acabamento',pronto:'Pronto',entregue:'Entregar'};
const prox=o=>{const n=ETAPAS[EI(o.etapa)+1];return n&&((D.emp.nomes||{})[n[0]]||VERBO[n[0]])};
const PORTES=['Moto','Carro pequeno','Carro médio','SUV','Caminhonete','Van e caminhão'];
const PAYS={dinheiro:['Dinheiro','💵','din'],pix:['Pix','⚡','pix'],debito:['Débito','💳','cart'],credito:['Crédito','💳','cart'],fiado:['Fiado','📒','fiado'],plano:['Plano mensal','🎟️','pix'],fidelidade:['Lavagem grátis','🎁','din']};
const REAIS=['dinheiro','pix','debito','credito'];
const CATS=[['💡','Energia'],['🚿','Água'],['🏠','Aluguel'],['👷','Salários'],['🔧','Manutenção'],['📣','Divulgação'],['🍽️','Alimentação'],['🧾','Impostos'],['📦','Outros']];
const FORA=['Compra de estoque','Vale','Acerto de comissão','Retirada do dono'];
const EMO=Object.fromEntries([...CATS.map(([e,n])=>[n,e]),['Compra de estoque','🧴'],['Vale','🤝'],['Acerto de comissão','👷'],['Retirada do dono','👤'],['Serviço','🚗'],['Plano','🎟️'],['Fiado recebido','📒'],['Outras entradas','➕'],['Reforço de caixa','💵']]);
const MSG0=[
 ['confirma','Agendamento confirmado','📅','Fala, {cliente}! 💦 Seu horário no {empresa} tá marcado: {data} às {hora}.\n\n🚗 {carro}\n🧽 {servico}\n💳 {valor} (aceitamos Pix e cartões)\n\nTe esperamos aqui!'],
 ['lembrete','Lembrete do horário','⏰','Oi, {cliente}! Passando pra lembrar do banho do seu {carro}: {data} às {hora}. 💦 Se precisar mudar, me avisa por aqui.'],
 ['recebido','Carro recebido','📝','{cliente}, seu {carro} já está com a gente! 💦\n\nPlaca: {placa}\n🧽 {servico}\n💳 {valor}\n🕐 Previsão: {previsao}\n\nAssim que ficar pronto eu te chamo.'],
 ['pronto','Carro pronto','✨','{cliente}, seu {carro} tá no brilho! ✨💦\n\nJá pode vir buscar aqui no {empresa}. Ficou {valor}.'],
 ['comprovante','Comprovante','🧾','*{empresa}*\nOrdem nº {numero} · {data}\n\nVeículo: {carro} · {placa}\nServiço: {servico}\nTotal: {valor}\nPagamento: {pagamento}\n\nValeu pela preferência! 💦'],
 ['avaliacao','Pedir avaliação','⭐','{cliente}, valeu por trazer seu {carro} no {empresa}! 💦 Curtiu o resultado? Conta pra gente como ficou. Se postar uma foto, marca a gente!'],
 ['sumido','Cliente sumido','👋','E aí, {cliente}! Seu {carro} tá com saudade de um banho? 💦 Faz tempo que ele não passa no {empresa}. Me fala o melhor dia que eu já separo seu horário.'],
 ['fiado','Lembrar pagamento','📒','Oi, {cliente}, tudo certo? Ficou {devendo} em aberto aqui no {empresa}. Quando puder acertar, me chama por aqui, pode ser no Pix ou cartão. Valeu!'],
 ['plano','Plano vencendo','🎟️','Oi, {cliente}! Seu {plano} vence dia {vencimento}. Bora renovar pra deixar o carro sempre no brilho? 💦']];
/* assinatura dos textos da versão anterior: só troca o que o usuário nunca editou */
const ass=t=>{let h=7;for(const c of t)h=(h*31+c.codePointAt(0))%2147483647;return h};
const ANTIGAS=[691827963, 970726874, 589880685, 84894976, 366136237, 785108164, 1362681028, 1369080735, 1836744852];
const VARS=['cliente','carro','placa','servico','valor','data','hora','previsao','numero','pagamento','empresa','devendo','plano','vencimento'];

/* ---------- armazenamento ---------- */
const CH='lavajato-v1';let semSalvar=false;
const ler=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}};
let D=NUVEM?null:ler(CH,null),papel=NUVEM?null:ler(CH+'-papel',null);
/*LOCAL*/const fotoSrc=f=>f;
function salvar(){try{localStorage.setItem(CH,JSON.stringify(D));semSalvar=false;return true}catch(e){semSalvar=true;toast('Não consegui salvar neste aparelho. Faça uma cópia em Ajustes.');return false}}/*FIM*/
const acha=(k,id)=>D[k].find(x=>x.id===id);
const V=id=>acha('veiculos',id)||{},C=id=>acha('clientes',id)||{},F=id=>acha('equipe',id),S=id=>acha('servicos',id),E=id=>acha('estoque',id);
const OS=id=>acha('os',id),cli=o=>C(V(o.vei).cli);

function base(){return{v:1,des:3,exemplo:false,num:1,
 emp:{nome:'Lava-Jato Ducha Car',end:'',tel:'',abre:8,fecha:18,vagas:2,debito:1.5,credito:3.5,meta:10,fidelidade:true,sumido:30},
 servicos:[
  {id:'s1',nome:'Lavagem simples',min:35,p:[25,40,45,55,65,100],ins:[['e1',80],['e5',1]]},
  {id:'s2',nome:'Lavagem completa',min:70,p:[40,70,80,95,115,170],ins:[['e1',120],['e2',40],['e3',60],['e5',2]]},
  {id:'s3',nome:'Higienização interna',min:180,p:[0,220,240,290,320,380],ins:[['e4',300],['e5',3]]},
  {id:'s4',nome:'Enceramento',min:60,p:[50,90,100,130,150,220],extra:true,ins:[['e2',90]]},
  {id:'s5',nome:'Lavagem de motor',min:30,p:[30,60,60,70,80,110],extra:true,ins:[['e6',150]]},
  {id:'s6',nome:'Limpeza de chassi',min:25,p:[20,35,35,45,55,90],extra:true,ins:[['e6',100]]}],
 estoque:[
  {id:'e1',nome:'Shampoo automotivo',emoji:'🧴',un:'ml',qtd:0,min:2000,custo:.018},
  {id:'e2',nome:'Cera líquida',emoji:'✨',un:'ml',qtd:0,min:800,custo:.045},
  {id:'e3',nome:'Pretinho para pneu',emoji:'🛞',un:'ml',qtd:0,min:1000,custo:.022},
  {id:'e4',nome:'Limpador de estofado',emoji:'🛋️',un:'ml',qtd:0,min:1500,custo:.026},
  {id:'e5',nome:'Pano de microfibra',emoji:'🧽',un:'un',qtd:0,min:20,custo:.4},
  {id:'e6',nome:'Desengraxante',emoji:'🪣',un:'ml',qtd:0,min:1000,custo:.02}],
 planos:[{id:'p1',nome:'Plano Essencial',valor:129.9,lav:4},{id:'p2',nome:'Plano Brilho',valor:219.9,lav:8}],
 msgs:MSG0.map(([id,nome,emoji,texto])=>({id,nome,emoji,texto})),
 clientes:[],veiculos:[],os:[],lanc:[],contas:[],movs:[],equipe:[],caixa:null,fechamentos:[]}}

/* traz dados de versões anteriores para o formato atual, sem apagar nada */
function migrar(D){
 if((D.des||0)<2)for(const v of D.veiculos){const m=adivinha(v.nome);if(m&&MOD[m].porte===MOD[v.mod].porte)v.mod=m}
 if((D.des||0)<3){const b=base().servicos;for(const x of D.servicos)if(x.p.length<6)x.p.push(D.exemplo?b.find(y=>y.id===x.id)?.p[5]||0:0);
  for(const m of D.msgs)if(ANTIGAS.includes(ass(m.texto)))m.texto=MSG0.find(x=>x[0]===m.id)?.[3]||m.texto}
 D.des=3;return D}

/* ---------- regras ---------- */
const precoS=(s,porte)=>+s.p[porte]||0;
const osAtivas=()=>D.os.filter(o=>!o.cancel);
const nomeServ=o=>o.itens.map(i=>i.nome).join(' + ');
const atrasado=o=>o.prev<Date.now()&&['fila','lavando','secagem','acabamento'].includes(o.etapa)||o.etapa==='agendado'&&o.quando<Date.now()-9e5;
const lanc=(tipo,cat,desc,valor,forma,x={})=>{const taxa=tipo==='e'&&(forma==='debito'||forma==='credito')?r2(valor*(+D.emp[forma]||0)/100):0;const l={id:uid(),tipo,cat,desc,valor:r2(valor),forma,taxa,em:Date.now(),...x};D.lanc.push(l);return l};
function consumir(o){if(o.baixou)return;o.baixou=true;let c=0;for(const i of o.itens)for(const[e,q]of(S(i.s)?.ins||[])){const p=E(e);if(!p)continue;p.qtd=r2(p.qtd-q);c+=q*p.custo;D.movs.push({id:uid(),e,tipo:'uso',qtd:-q,em:o.ts.lavando||Date.now(),desc:'Ordem '+o.num})}o.custo=r2(c)}
function setEtapa(o,et,em=Date.now()){o.etapa=et;o.ts[et]=em;if(EI(et)>=2)consumir(o)}
function registrar(o,forma,em=Date.now()){const c=cli(o),f=F(o.func);
 o.pago={forma,em};o.com=r2(o.total*(f?.com||0)/100);
 if(REAIS.includes(forma))lanc('e','Serviço',`Ordem ${o.num} · ${V(o.vei).nome}`,o.total,forma,{os:o.id,em});
 if(forma==='plano'&&c.plano)c.plano.usadas++;
 if(D.emp.fidelidade&&c.id){if(forma==='fidelidade')c.selos=Math.max(0,(c.selos||0)-D.emp.meta);else c.selos=(c.selos||0)+1}}
function estornar(o){if(!o.pago)return;const c=cli(o);D.lanc=D.lanc.filter(l=>l.os!==o.id);if(o.pago.forma==='plano'&&c.plano)c.plano.usadas=Math.max(0,c.plano.usadas-1);if(D.emp.fidelidade&&c.id)c.selos=o.pago.forma==='fidelidade'?(c.selos||0)+D.emp.meta:Math.max(0,(c.selos||0)-1);o.pago=null;o.com=0}
const fiadosDe=id=>osAtivas().filter(o=>o.pago?.forma==='fiado'&&!o.pago.recebido&&(!id||V(o.vei).cli===id));
const planoDe=c=>c?.plano&&D.planos.find(p=>p.id===c.plano.id);
const planoOk=c=>{const p=planoDe(c);return p&&c.plano.vence>=hoje0()&&c.plano.usadas<p.lav};
const ultima=c=>Math.max(0,...osAtivas().filter(o=>V(o.vei).cli===c.id&&o.etapa!=='agendado').map(o=>o.criado));
const sumidos=()=>D.clientes.filter(c=>{const u=ultima(c);return u&&Date.now()-u>D.emp.sumido*DIA});
function dre(a,b){const os=osAtivas().filter(o=>o.pago&&o.pago.em>=a&&o.pago.em<b),l=D.lanc.filter(x=>x.em>=a&&x.em<b);
 const fat=r2(soma(os.filter(o=>!['plano','fidelidade'].includes(o.pago.forma)),o=>o.total)+soma(l.filter(x=>x.tipo==='e'&&['Plano','Outras entradas'].includes(x.cat)),x=>x.valor));
 const taxa=soma(l,x=>x.taxa),prod=r2(soma(os,o=>o.custo)+soma(D.movs.filter(m=>m.tipo==='perda'&&m.em>=a&&m.em<b),m=>m.valor)),com=soma(os,o=>o.com);
 const desps=l.filter(x=>x.tipo==='s'&&!FORA.includes(x.cat)),desp=soma(desps,x=>x.valor);
 return{fat,taxa,prod,com,desp,desps,luc:r2(fat-taxa-prod-com-desp),os,l}}
const saldoCom=f=>{const g=soma(osAtivas().filter(o=>o.func===f.id&&o.pago),o=>o.com),p=soma(D.lanc.filter(l=>l.func===f.id&&['Vale','Acerto de comissão'].includes(l.cat)),l=>l.valor);return r2(g-p)};
const gaveta=()=>D.caixa?r2(D.caixa.fundo+soma(D.lanc.filter(l=>l.forma==='dinheiro'&&l.em>=D.caixa.em),l=>l.tipo==='e'?l.valor:-l.valor)):0;
const baixos=()=>D.estoque.filter(p=>p.qtd<=p.min);
const vencidas=()=>D.contas.filter(c=>!c.pago&&deYmd(c.venc)<=hoje0());
const reservas=t=>osAtivas().filter(o=>o.etapa==='agendado'&&o.quando>=t&&o.quando<t+36e5);
function periodo(p){const h=hoje0(),am=maisDias(h,1);if(p==='hoje')return[h,am];if(p==='sem')return[maisDias(h,-6),am];const d=new Date(h);if(p==='ant')return[new Date(d.getFullYear(),d.getMonth()-1,1).getTime(),new Date(d.getFullYear(),d.getMonth(),1).getTime()];return[new Date(d.getFullYear(),d.getMonth(),1).getTime(),am]}
function preencher(t,x={}){const o=x.os,c=x.cli||(o?cli(o):{}),v=o?V(o.vei):D.veiculos.find(v=>v.cli===c.id)||{},p=planoDe(c);
 const q=o?(o.etapa==='agendado'?o.quando:o.pago?.em||o.criado):Date.now();
 const m={cliente:(c.nome||'cliente').split(' ')[0],carro:v.nome||'carro',placa:vePlaca(v.placa)||'',servico:o?nomeServ(o):'',valor:o?R(o.total):'',data:dia(q),hora:hora(q),previsao:o?(ehHoje(o.prev)?'':dia(o.prev)+' às ')+hora(o.prev):'',numero:o?.num||'',pagamento:o?.pago?PAYS[o.pago.forma][0]:'a pagar',empresa:D.emp.nome,devendo:R(soma(fiadosDe(c.id||'-'),o=>o.total)),plano:p?.nome||'plano',vencimento:c.plano?dia(c.plano.vence):''};
 return t.replace(/\{(\w+)\}/g,(a,k)=>k in m?m[k]:a)}

/* ---------- dados de exemplo ---------- */
function exemplo(){D=base();D.exemplo=true;let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)],ag=Date.now();
 D.emp.tel='(11) 95555-0100';D.emp.end='Rua do Exemplo, 100';
 [9000,2600,3100,1200,64,2900].forEach((q,i)=>D.estoque[i].qtd=q);
 D.equipe=[{id:'f1',nome:'Marcos',com:20},{id:'f2',nome:'Diego',com:18},{id:'f3',nome:'Bruna',com:20}];
 const L=[['Ana Souza','T-Cross','tcross','#c62330','RKA2B31'],['Carlos Lima','Onix','hatch','#f4f6f8','QGH4C52'],['Fernanda Alves','Corolla','sedan','#b9c2cb','OWX7731'],['João Pedro','Hilux','dupla','#23282f','RGN5D18'],['Patrícia Melo','Compass','suv','#66717d','QFT8E09'],['Rogério Dias','CG 160','moto','#c62330','OJL3345'],['Luana Castro','T-Cross','tcross','#1d5fb0','RQM1F77'],['Marcelo Nunes','Kwid','mini','#f2b81f','RKE9G40'],['Beatriz Rocha','HB20S','sedan','#f4f6f8','QGZ6H25'],['Sérgio Prado','SW4','suv','#f4f6f8','RLB3J84'],['Camila Reis','T-Cross','tcross','#b9c2cb','RNA7K12'],['Tiago Moura','Strada','picape','#c62330','QHS2L66']];
 L.forEach(([nome,n,mod,cor,placa],i)=>{D.clientes.push({id:'c'+i,nome,tel:`(11) 95555-01${p2(i+1)}`,selos:0,obs:''});D.veiculos.push({id:'v'+i,cli:'c'+i,placa,nome:n,mod,cor})});
 const nova=(vi,ids,func,criado,x={})=>{const v=D.veiculos[vi],itens=ids.map(id=>({s:id,nome:S(id).nome,valor:precoS(S(id),MOD[v.mod].porte)}));const o={id:uid()+D.num,num:D.num++,vei:v.id,itens,desc:0,total:soma(itens,i=>i.valor),func,criado,prev:criado+ids.reduce((a,i)=>a+S(i).min,0)*6e4+12e5,etapa:'fila',ts:{fila:criado},marcas:[],obj:'',fotos:[],obs:'',custo:0,com:0,...x};D.os.push(o);return o};
 const est=D.estoque.map(p=>p.qtd);
 for(let d=38;d>=1;d--){const b=maisDias(hoje0(),-d),wd=new Date(b).getDay();if(!wd)continue;const n=(wd===6?5:wd===5?4:2)+Math.floor(rnd()*2);
  for(let k=0;k<n;k++){let vi=Math.floor(rnd()*12);if((vi===4||vi===11)&&d<34)vi=pick([0,1,2,6]);const m=D.veiculos[vi].mod==='moto';const t=b+pick([8,9,9,10,10,11,13,14,15,15,16])*36e5+Math.floor(rnd()*50)*6e4;
   const o=nova(vi,rnd()<.45?['s1']:rnd()<.8?['s2']:rnd()<.5||m?['s2','s4']:['s3'],pick(['f1','f1','f2','f3']),t);const min=o.itens.reduce((a,i)=>a+S(i.s).min,0);
   o.ts.lavando=t+9e5;consumir(o);o.ts.acabamento=t+9e5+min*36e3;o.ts.pronto=t+9e5+min*6e4;o.ts.entregue=o.ts.pronto+18e5;o.etapa='entregue';registrar(o,pick(['pix','pix','pix','dinheiro','credito','debito']),o.ts.entregue)}}
 D.estoque.forEach((p,i)=>p.qtd=est[i]);D.movs=D.movs.slice(-12);
 D.clientes.forEach((c,i)=>c.selos=i===1?10:c.selos%10);
 D.clientes[2].plano={id:'p1',ini:maisDias(hoje0(),-18),vence:maisDias(hoje0(),12),usadas:2};D.clientes[8].plano={id:'p2',ini:maisDias(hoje0(),-27),vence:maisDias(hoje0(),3),usadas:6};
 [2,8].forEach(i=>{const p=planoDe(D.clientes[i]);lanc('e','Plano',`${p.nome} · ${D.clientes[i].nome}`,p.valor,'pix',{em:D.clientes[i].plano.ini+36e6})});
 const mi=6e4;D.caixa={em:ag-300*mi,fundo:100,por:'Dono'};
 const e1=nova(5,['s1'],'f2',ag-230*mi);e1.ts.lavando=ag-215*mi;consumir(e1);e1.ts.entregue=ag-170*mi;e1.etapa='entregue';registrar(e1,'dinheiro',ag-172*mi);
 const e2=nova(9,['s2'],'f1',ag-200*mi);e2.ts.lavando=ag-185*mi;consumir(e2);e2.ts.entregue=ag-95*mi;e2.etapa='entregue';registrar(e2,'pix',ag-96*mi);
 const e3=nova(3,['s2'],'f3',ag-190*mi);e3.ts.lavando=ag-150*mi;consumir(e3);e3.ts.entregue=ag-60*mi;e3.etapa='entregue';registrar(e3,'fiado',ag-61*mi);
 const a1=nova(6,['s2'],'f1',ag-120*mi);setEtapa(a1,'lavando',ag-90*mi);setEtapa(a1,'pronto',ag-8*mi);
 const a2=nova(2,['s2','s4'],'f3',ag-110*mi);setEtapa(a2,'lavando',ag-80*mi);setEtapa(a2,'acabamento',ag-22*mi);a2.prev=ag+25*mi;
 const a3=nova(0,['s2'],'f2',ag-55*mi,{marcas:[{x:24,y:62,t:'Risco'}],obj:'Óculos no console'});setEtapa(a3,'lavando',ag-18*mi);a3.prev=ag+40*mi;
 const a4=nova(7,['s1'],'f1',ag-70*mi);setEtapa(a4,'lavando',ag-40*mi);setEtapa(a4,'secagem',ag-12*mi);a4.prev=ag-6*mi;
 nova(3,['s1','s5'],'f3',ag-20*mi);nova(5,['s1'],'',ag-6*mi);
 const pr=new Date(ag);pr.setMinutes(0,0,0);const ph=pr.getTime()+36e5;
 const agd=(vi,ids,q,x={})=>{const o=nova(vi,ids,'',ag-DIA,{quando:q,...x});o.etapa='agendado';o.ts={agendado:ag-DIA};o.prev=q+ids.reduce((a,i)=>a+S(i).min,0)*mi+12e5};
 if(ehHoje(ph)&&new Date(ph).getHours()<18)agd(10,['s2'],Math.max(ph,hoje0()+8*36e5));
 agd(8,['s1'],maisDias(hoje0(),1)+9*36e5);agd(9,['s2','s4'],maisDias(hoje0(),1)+9*36e5,{leva:'Rua das Flores, 20'});agd(1,['s3'],maisDias(hoje0(),2)+14*36e5);
 const h=hoje0();lanc('s','Aluguel','Aluguel do ponto',900,'pix',{em:maisDias(h,-9)+36e6});lanc('s','Energia','Conta de energia',318.4,'pix',{em:maisDias(h,-6)+36e6});lanc('s','Compra de estoque','Shampoo 5 L',90,'pix',{em:maisDias(h,-4)+36e6});lanc('s','Vale','Vale para Diego',50,'dinheiro',{func:'f2',em:maisDias(h,-2)+36e6});lanc('s','Alimentação','Café da equipe',18,'dinheiro',{em:ag-150*mi});
 D.contas=[{id:'k1',desc:'Conta de água',cat:'Água',valor:264.9,venc:ymd(maisDias(h,-1)),rec:true},{id:'k2',desc:'Internet',cat:'Outros',valor:99.9,venc:ymd(maisDias(h,5)),rec:true},{id:'k3',desc:'Aluguel do ponto',cat:'Aluguel',valor:900,venc:ymd(maisDias(h,21)),rec:true}]}

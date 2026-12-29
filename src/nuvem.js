/* ---------- versão online: login e sincronização ----------
   D continua sendo a memória do app. A cada salvar() vai para a fila só o que mudou. */
const LISTAS=['servicos','estoque','planos','msgs','clientes','veiculos','os','lanc','contas','movs','equipe','fechamentos'];
const SOMAR={estoque:['qtd'],clientes:['selos']},KN='lavajato-nuvem';
let CX=ler(KN+'-acesso',null),FILA=ler(KN+'-fila',[]),rev=0,base0={},ordem={},estado='ok',FOTO={},ocupado=false,mudouTela=false,ultErro='',deNovo=false;
const guardar=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
const vazio=()=>({...base(),servicos:[],estoque:[],planos:[],msgs:[],num:1});
const sit=(c,d)=>c==='os'?[d.etapa,!!d.pago,!!d.pago?.recebido,!!d.cancel].join():c==='contas'?String(!!d.pago):c==='cfg'?String(d.v?.em||0):'';
function* tudoDe(D){for(const c of LISTAS)for(const x of D[c]){x.id??=uid();yield[c,x.id,x]}if(D.emp)yield['cfg','emp',D.emp];yield['cfg','caixa',{v:D.caixa||null}]}
const semId=(c,x)=>{if(c==='cfg')return x;const{id,...d}=x;return d};
function retrato(){base0={};for(const[c,id,x]of tudoDe(D))base0[c+'/'+id]=JSON.stringify(semId(c,x))}
function diferenca(){const ops=[],vistos=new Set(),fotos=[];
 for(const[c,id,x]of tudoDe(D)){const k=c+'/'+id;vistos.add(k);
  if(c==='os')x.fotos=x.fotos.map(f=>{if(f.startsWith('f:'))return f;const n=uid();FOTO[n]=f;fotos.push({id:n,dados:f});return'f:'+n});
  const t=JSON.stringify(semId(c,x)),a=base0[k];if(t===a)continue;const n=JSON.parse(t);
  if(!a){if(c==='cfg'&&id==='caixa'&&!n.v){base0[k]=t;continue}ops.push({c,id,novo:true,set:n});base0[k]=t;continue}
  const v=JSON.parse(a),op={c,id};for(const f of new Set([...Object.keys(n),...Object.keys(v)])){if(JSON.stringify(n[f])===JSON.stringify(v[f]))continue;if(SOMAR[c]?.includes(f)&&f in v)(op.inc||={})[f]=r2((n[f]||0)-(v[f]||0));else(op.set||={})[f]=n[f]??null}
  if(op.set||op.inc){if(['os','contas','cfg'].includes(c))op.sit=sit(c,v);ops.push(op)}base0[k]=t}
 for(const k of Object.keys(base0))if(!vistos.has(k)){const[c,id]=k.split('/');if(c!=='cfg')ops.unshift({c,id,del:true});delete base0[k]}
 return{ops,fotos}}
function persistir(){const a=guardar(KN+'-fila',FILA);if(!guardar(KN+'-dados',{D,rev,ordem}))guardar(KN+'-dados',null);return a}
function salvar(){const{ops,fotos}=diferenca();for(const f of fotos)FILA.push({foto:f});for(let i=0;i<ops.length;i+=300)FILA.push({id:uid(),ops:ops.slice(i,i+300)});
 semSalvar=!persistir();sincronizar();return true}

async function api(m,p,b){const r=await fetch('/api'+p,{method:m,headers:{...(b?{'Content-Type':'application/json'}:{}),...(CX?{Authorization:'Bearer '+CX.token}:{})},body:b&&JSON.stringify(b),signal:AbortSignal.timeout(25e3)});
 let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j)throw Object.assign(new Error(j?.erro||'Sem resposta do servidor'),{st:r.ok?502:r.status});return j}
async function sincronizar(){if(!CX)return;if(ocupado){deNovo=true;return}ocupado=true;const dono0=CX.token;let refaz=false,aviso='';
 try{
  do{deNovo=false;
   while(FILA.length){const x=FILA[0];
    try{await(x.foto?api('POST','/fotos',x.foto):api('POST','/dados',x))}
    catch(e){if(CX?.token!==dono0)return;if(!e.st||e.st===401||e.st>=500||e.st===429)throw e;aviso=e.message;refaz=true}
    if(CX?.token!==dono0)return;FILA.shift();guardar(KN+'-fila',FILA)}
   if(refaz||!rev){const l=[];let r=0,p;do{p=await api('GET','/dados?tudo=1&desde='+r);l.push(...p.l);r=p.rev}while(p.mais);if(CX?.token!==dono0)return;if(FILA.length){deNovo=true;continue}receber(l,true);rev=r;quem(p.eu);refaz=false}
   else{let p;do{p=await api('GET','/dados?desde='+rev);if(CX?.token!==dono0)return;if(FILA.length){deNovo=true;break}const troca=p.eu.papel!==papel;quem(p.eu);if(troca){rev=0;deNovo=true;break}if(p.l.length)receber(p.l);rev=p.rev}while(p.mais)}
  }while(deNovo||FILA.length);
  estado='ok';if(D&&!D.emp.nome&&papel==='dono')semear();persistir();if(aviso)toast(aviso)
 }catch(e){estado='fora';if(e.st===401){sair(true,e.message);return}ultErro=e.message}
 finally{ocupado=false;pintar();if(CX&&(FILA.length&&estado==='ok'||CX.token!==dono0))sincronizar()}}
/* altera os objetos no lugar: telas abertas continuam apontando para o registro certo */
function receber(l,tudo){if(!D)D=vazio();if(tudo){const tem=new Set(l.map(x=>x.c+'/'+x.id));for(const c of LISTAS)D[c]=D[c].filter(x=>tem.has(c+'/'+x.id));if(!tem.has('cfg/emp'))D.emp={};if(!tem.has('cfg/caixa'))D.caixa=null}
 const troca=(o,d)=>{for(const k of Object.keys(o))if(k!=='id')delete o[k];Object.assign(o,d)};
 const idx={};
 for(const{c,id,o,d}of l){const k=c+'/'+id;
  if(c==='cfg'){if(id==='emp'){if(d)troca(D.emp,d)}else D.caixa=d?.v||null;continue}
  idx[c]||=new Map(D[c].map(x=>[x.id,x]));const x=idx[c].get(id);
  if(!d){if(x){D[c]=D[c].filter(y=>y!==x);idx[c].delete(id)}delete ordem[k];continue}
  if(x)troca(x,d);else{const n={id,...d};D[c].push(n);idx[c].set(id,n)}ordem[k]=o}
 for(const c of new Set(l.map(x=>x.c)))if(c!=='cfg')D[c].sort((a,b)=>(ordem[c+'/'+a.id]||0)-(ordem[c+'/'+b.id]||0));
 D.num=D.os.reduce((m,o)=>Math.max(m,o.num),0)+1;D.exemplo=false;retrato();mudouTela=true}
function semear(){const b=base();b.emp.nome=CX.eu.loja;D=b;base0={};salvar();mudouTela=true;toast('Lava-jato criado! Confira os preços em Serviços.')}
function quem(eu){CX.eu=eu;papel=eu.papel;guardar(KN+'-acesso',CX)}
/* não redesenha enquanto a pessoa digita ou arrasta */
function pintar(){if(!CX)return;if(D?.emp?.nome&&$('entry').style.display!=='none'&&!$('entry').classList.contains('out')&&$('lg-pin')){entrarNoApp();return}
 if(!D?.emp?.nome){telaCarregando();return}
 const s=document.querySelector('.sync');if(s){s.className='sync'+(estado==='fora'||semSalvar?' err':'');s.innerHTML='<i></i>'+statusTxt()}
 if(!mudouTela||arr||$('page').contains(document.activeElement)&&/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName))return;
 mudouTela=false;$('entry').style.display='none';render();if(sheet.a==='os'&&sheet.os){OS(sheet.os)?verOS(sheet.os):closeM()}}
const statusTxt=()=>estado==='fora'?(FILA.length?'Sem internet, envio quando voltar':'Sem internet'):FILA.length?'Enviando…':'Tudo salvo na nuvem';
setInterval(()=>{if(!document.hidden)sincronizar()},1e4);addEventListener('online',()=>sincronizar());document.addEventListener('visibilitychange',()=>{if(!document.hidden)sincronizar()});
addEventListener('storage',e=>{if(e.key===KN+'-acesso'&&(ler(e.key,null)?.token!==CX?.token))location.reload()});

/* fotos ficam fora dos dados e só baixam quando alguém abre a ordem */
const fotoSrc=f=>{if(!f.startsWith('f:'))return f;const id=f.slice(2);if(FOTO[id])return FOTO[id];const q=FILA.find(x=>x.foto?.id===id);if(q)return FOTO[id]=q.foto.dados;
 if(!(id in FOTO)){FOTO[id]='';api('GET','/fotos/'+id).then(r=>{FOTO[id]=r.dados;document.querySelectorAll(`img[data-foto="${id}"]`).forEach(i=>i.src=r.dados)}).catch(()=>{delete FOTO[id]})}
 return'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 4 3%22%3E%3Crect width=%224%22 height=%223%22 fill=%22%23dde6ee%22/%3E%3C/svg%3E'};

/* ---------- entrar, conta e acessos ---------- */
function capa(h){const e=$('entry');e.classList.remove('out');e.style.display='';$('ent').innerHTML=h}
function telaLogin(er=''){const u=ler(KN+'-ultimo',{});capa(`<div style="display:grid;place-items:center">${LOGO(92)}</div><h1>${esc(u.loja||'Lava-jato')}</h1><p>Entre para ver o pátio</p><div style="border-radius:22px;overflow:hidden;margin-top:16px">${cena('tcross','#c62330','lavando')}</div>
 <form class="g login" onsubmit="event.preventDefault();fazerLogin(this)"><label class="f">Código do lava-jato<input id="lg-cod" autocapitalize="characters" autocomplete="organization" required value="${esc(u.codigo||'')}"></label><label class="f">Usuário<input id="lg-usu" autocapitalize="none" autocomplete="username" required value="${esc(u.login||'')}"></label><label class="f">PIN<input id="lg-pin" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8" required></label><p id="lg-er" class="c-r" role="alert" style="margin:0">${esc(er)}</p><button class="btn full verde" id="lg-ok">Entrar</button></form>`)}
async function fazerLogin(){const b=$('lg-ok'),codigo=$('lg-cod').value.trim().toUpperCase(),login=$('lg-usu').value.trim().toLowerCase(),pin=$('lg-pin').value;b.disabled=true;b.textContent='Entrando…';
 try{const r=await api('POST','/entrar',{codigo,login,pin});limpar();CX={token:r.token};const p=await api('GET','/dados?tudo=1&desde=0');quem(p.eu);guardar(KN+'-ultimo',{codigo,login,loja:p.eu.loja});page='patio';await sincronizar()}
 catch(e){if(CX&&!CX.eu)CX=null;const m=$('lg-er');if(m){m.textContent=e.st?e.message:'Sem internet. Tente de novo.';b.disabled=false;b.textContent='Entrar'}}}
function entrarNoApp(){const e=$('entry');mudouTela=false;render();e.classList.add('out');setTimeout(()=>{e.style.display='none';$('ent').innerHTML=''},460)}
function telaCarregando(){const fora=estado==='fora';capa(`<div style="display:grid;place-items:center">${LOGO(92)}</div><h1>${esc(CX.eu?.loja||'Lava-jato')}</h1><p>${fora?'Não consegui falar com a nuvem. Confira a internet.':papel&&papel!=='dono'&&rev===0&&estado==='ok'?'O dono precisa entrar primeiro para preparar o sistema.':'Carregando…'}</p><button class="btn full" style="margin-top:18px" onclick="sincronizar()">Tentar de novo</button><button class="btn full out" style="margin-top:10px" onclick="sair(true)">Sair</button>`)}
function limpar(){for(const k of['-dados','-fila','-acesso'])guardar(KN+k,null);D=null;papel=null;CX=null;FILA=[];rev=0;base0={};ordem={};FOTO={};estado='ok';semSalvar=false}
function sair(ja,er=''){if(!ja){if(FILA.length)return perguntar('Sair agora?','Ainda há mudanças que não foram enviadas. Se sair, elas se perdem.','Sair mesmo assim',()=>sair(true));}closeM();limpar();$('page').innerHTML='';telaLogin(er)}
function entrada(){const e=CX.eu,n={dono:'Dono',atendente:'Atendente',lavador:'Lavador'};sheet.a=null;sheet(`<h2>${esc(e.nome)}</h2><p class="sub">${n[e.papel]} · ${esc(e.loja)}</p><div class="li"><span>Código do lava-jato</span><b>${esc(e.codigo)}</b></div><div class="li"><span>Usuário</span><b>${esc(e.login)}</b></div><div class="li"><span>Situação</span><b>${statusTxt()}</b></div>${dono()?'<button class="btn full" style="margin-top:14px" onclick="acessos()">Acessos da equipe</button>':''}<button class="btn full out" style="margin-top:10px" onclick="mudarPin()">Trocar meu PIN</button><button class="btn full out c-r" style="margin-top:10px" onclick="sair()">Sair</button>`)}
/* formulário que espera a resposta do servidor antes de fechar */
function pedir(t,sub,l,fn,extra=''){campos(t,l,()=>'',extra);const s=$('modal').querySelector('.sheet h2');if(sub)s.insertAdjacentHTML('afterend',`<p class="sub">${sub}</p>`);const b=[...$('modal').querySelectorAll('button')].find(x=>x.getAttribute('onclick')==='okCampos()');b.removeAttribute('onclick');l.forEach(([k])=>{if(k.startsWith('pin')){const i=$('f-'+k);i.type='password';i.inputMode='numeric';i.maxLength=8;i.autocomplete='new-password'}});
 b.onclick=async()=>{const x={};for(const[k]of l)x[k]=$('f-'+k).value.trim();b.disabled=true;try{await fn(x)}catch(e){toast(e.st?e.message:'Precisa de internet para isso.')}b.disabled=false}}
function mudarPin(){pedir('Trocar meu PIN','Os outros aparelhos com o seu usuário vão pedir o PIN novo.',[['pina','PIN atual',''],['pinn','PIN novo (4 a 8 números)','']],async x=>{const r=await api('POST','/pin',{atual:x.pina,novo:x.pinn});CX.token=r.token;guardar(KN+'-acesso',CX);closeM();toast('PIN trocado')})}
const PERFIS=[['atendente','Atendente: recebe carros, agenda e caixa'],['lavador','Lavador: pátio e estoque, sem valores'],['dono','Dono: vê tudo']];let ACS=[];
async function acessos(){sheet.a=null;try{ACS=await api('GET','/usuarios')}catch(e){return toast(e.st?e.message:'Precisa de internet para isso.')}
 sheet(`<h2>Acessos da equipe</h2><p class="sub">Cada pessoa entra no próprio celular com o código <b>${esc(CX.eu.codigo)}</b>, o usuário e o PIN dela.</p><div class="card" style="margin-top:14px">${ACS.map((u,i)=>`<div class="row"><div class="x"><b>${esc(u.nome)}${u.ativo?'':' (bloqueado)'}</b><small>${esc(u.login)} · ${esc(PERFIS.find(p=>p[0]===u.papel)[1].split(':')[0])}</small></div><button class="btn sm out" onclick="editAcesso(${i})">Editar</button></div>`).join('')}</div><button class="btn full verde" style="margin-top:14px" onclick="novoAcesso()">${ic('plus')}Novo acesso</button>`)}
function novoAcesso(){pedir('Novo acesso','',[['nome','Nome',''],['login','Usuário (sem espaço)',''],['pin','PIN (4 a 8 números)',''],['papel','Perfil','lavador','sel',PERFIS]],async x=>{await api('POST','/usuarios',x);await acessos();toast('Acesso criado')})}
function editAcesso(i){const u=ACS[i],eu=u.id===CX.eu.id;if(eu)return mudarPin();pedir('Editar acesso',esc(u.login),[['nome','Nome',u.nome],['pin','PIN novo (vazio mantém o atual)',''],['papel','Perfil',u.papel,'sel',PERFIS]],async x=>{if(!x.pin)delete x.pin;await api('PATCH','/usuarios/'+u.id,x);await acessos();toast('Salvo')},`<button class="btn full out ${u.ativo?'c-r':''}" style="margin-top:10px" onclick="ligaAcesso(${i})">${u.ativo?'Bloquear acesso':'Liberar acesso'}</button>`)}
async function ligaAcesso(i){try{await api('PATCH','/usuarios/'+ACS[i].id,{ativo:!ACS[i].ativo});await acessos()}catch(e){toast(e.st?e.message:'Precisa de internet para isso.')}}
function iniciar(){const c=ler(KN+'-dados',null);if(!CX?.token)return telaLogin();papel=CX.eu?.papel;if(c){D=c.D;rev=c.rev;ordem=c.ordem;retrato()}if(D?.emp?.nome){$('entry').style.display='none';render()}else telaCarregando();sincronizar()}

// Três aparelhos ao mesmo tempo. Uso: DATABASE_URL (banco de teste) + node dev.js na porta 3100 + node tests/navegador.mjs
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const U = process.env.URL_APP || 'http://127.0.0.1:3100', OUT = process.env.SAIDA || '/tmp', AK = process.env.ADMIN_KEY, cod = 'N' + Date.now().toString(36).toUpperCase();
let ok = 0, bad = 0; const A = (n, c, x = '') => { c ? ok++ : bad++; if (!c) console.log('FALHOU', n, x); };
const post = (p, b, h) => fetch(U + '/api' + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }).then(r => r.json());
await post('/admin/lojas', { codigo: cod, nome: 'Ducha Teste', dono: { nome: 'Rafa', login: 'dono', pin: '1234' } }, { 'x-admin-key': AK });
const b = await chromium.launch();
const cel = async (n, vp = { width: 390, height: 844 }) => { const c = await b.newContext({ viewport: vp }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', e => A('js ' + n, 0, e.message)); await p.goto(U); return p; };
const entra = async (p, l, pin) => { await p.fill('#lg-cod', cod.toLowerCase()); await p.fill('#lg-usu', l); await p.fill('#lg-pin', pin); await p.click('#lg-ok'); };
const quieto = p => p.waitForFunction(() => !FILA.length && !ocupado && estado === 'ok');
const sinc = async p => { await p.evaluate(() => sincronizar()); await p.waitForTimeout(150); await quieto(p); };
try {
  const d = await cel('dono'); await d.waitForTimeout(400); await d.screenshot({ path: OUT + '/w-login.png' });
  await entra(d, 'dono', '9999'); await d.waitForSelector('#lg-er:has-text("incorretos")'); A('pin errado avisa', 1);
  await d.fill('#lg-pin', '1234'); await d.click('#lg-ok'); await d.waitForTimeout(800); if (process.env.DEBUG) console.log(await d.evaluate(() => JSON.stringify([papel, rev, estado, ultErro, FILA.length, ocupado, D && D.servicos.length, $('entry').style.display, $('ent').textContent.slice(0, 300)]))); await d.waitForFunction(() => D?.servicos.length === 6 && $('entry').style.display === 'none'); await quieto(d);
  A('começa pronto', await d.evaluate(() => papel === 'dono' && D.emp.nome === 'Ducha Teste' && !D.exemplo && D.msgs.length === 9));
  await d.click('.cfg'); await d.click('text=Acessos da equipe');
  for (const [n, l, pf] of [['Bia', 'bia', 'atendente'], ['Zeca', 'zeca', 'lavador']]) { await d.click('text=Novo acesso'); await d.fill('#f-nome', n); await d.fill('#f-login', l); await d.fill('#f-pin', '4321'); await d.selectOption('#f-papel', pf); await d.click('.sheet button:has-text("Salvar")'); await d.waitForSelector(`.sheet .row:has-text("${l}")`); }
  await d.waitForTimeout(400); await d.screenshot({ path: OUT + '/w-acessos.png' });
  await d.evaluate(() => { closeM(); D.equipe.push({ id: 'z1', nome: 'Zeca', com: 20 }); D.estoque[0].qtd = 5000; salvar(); }); await quieto(d);
  const a = await cel('atendente'), l = await cel('lavador'); await Promise.all([entra(a, 'bia', '4321'), entra(l, 'zeca', '4321')]);
  await Promise.all([a, l].map(p => p.waitForFunction(() => D?.emp?.nome && $('entry').style.display === 'none')));
  A('perfil lavador', await l.evaluate(() => papel === 'lavador' && !D.lanc.length && !document.body.innerText.includes('Faturado')));
  // atendente recebe o carro, com foto
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
  await a.click('text=Novo veículo'); await a.fill('#n-placa', 'RKA2B31'); await a.fill('#n-nome', 'T-Cross'); await a.fill('#n-cli', 'Ana'); await a.fill('#n-tel', '11988887777'); await a.click('.opt:has-text("Lavagem simples")'); await a.click('.chips button:has-text("Zeca")');
  await a.setInputFiles('#n-foto', { name: 'f.png', mimeType: 'image/png', buffer: png }); await a.waitForSelector('.fotos img'); await a.click('text=Colocar na fila'); await a.click('.sheet >> text=Fechar'); await quieto(a);
  await sinc(l); A('lavador vê o carro sozinho', (await l.textContent('#k-fila')).includes('T-Cross')); await l.screenshot({ path: OUT + '/w-lavador.png' });
  A('sem telefone no lavador', !(await l.evaluate(() => JSON.stringify(localStorage))).includes('988887777'));
  await l.click('.kc .in'); await l.waitForFunction(() => document.querySelector('.fotos img')?.src.startsWith('data:image/jpeg')); A('foto chega', 1); await l.evaluate(() => closeM());
  await l.click('#k-fila .av'); await quieto(l); await sinc(d);
  A('dono vê lavando', (await d.textContent('#k-lavando')).includes('T-Cross')); A('baixou produto', await d.evaluate(() => D.estoque[0].qtd) === 4920); A('custo no servidor', await d.evaluate(() => D.os[0].custo > 1));
  // conflito: atendente desatualizada tenta a mesma etapa
  A('atendente ainda na fila', await a.evaluate(() => D.os[0].etapa) === 'fila'); await a.evaluate(() => avancar(D.os[0].id)); await a.waitForTimeout(300); await quieto(a);
  A('conflito volta ao certo', await a.evaluate(() => D.os[0].etapa === 'lavando' && D.estoque[0].qtd === 4920)); A('avisa', (await a.textContent('.toast')).includes('Outro aparelho'));
  // internet cai no lavador, continua mexendo, volta
  await l.context().setOffline(true); await l.click('#k-lavando .av'); await l.waitForFunction(() => estado === 'fora'); await l.click('#k-secagem .av'); await l.waitForTimeout(200);
  A('mostra sem internet', (await l.textContent('.sync')).includes('Sem internet')); await l.screenshot({ path: OUT + '/w-fora.png' });
  await l.context().setOffline(false); await l.reload(); await l.waitForTimeout(300); await quieto(l); await sinc(d); A('envia ao voltar', await d.evaluate(() => D.os[0].etapa) === 'acabamento');
  // recebe e entrega
  await sinc(a); await a.evaluate(() => { cobrar(D.os[0].id, true); }); await a.click('.pay:has-text("Pix")'); await a.click('text=Confirmar'); await quieto(a); await sinc(d); await sinc(l);
  A('entregue e pago', await d.evaluate(() => D.os[0].etapa === 'entregue' && D.lanc.length === 1 && D.os[0].com === 11 && D.clientes[0].selos === 1), await d.evaluate(() => JSON.stringify([D.os[0].etapa, D.lanc.length, D.os[0].com, D.clientes[0].selos])));
  A('atendente sem comissão', await a.evaluate(() => D.os[0].com) === 0);
  await a.evaluate(() => { ir('caixa'); abrirCx(); }); await a.fill('#f-f', '80'); await a.click('.sheet button:has-text("Salvar")'); await quieto(a); await sinc(d); A('caixa aberto nos dois', await d.evaluate(() => D.caixa?.fundo) === 80);
  // digitação não é interrompida
  await d.evaluate(() => ir('clientes')); await d.click('#bcli'); await d.keyboard.type('An'); await a.evaluate(() => { D.clientes[0].obs = 'x'; salvar(); }); await quieto(a); await sinc(d); await d.keyboard.type('a'); A('não perde digitação', await d.inputValue('#bcli') === 'Ana');
  // dados grandes de uma cópia antiga entram e voltam iguais
  const cop = OUT + '/copia.json'; const o = await b.newPage(); await o.goto('file://' + new URL('../lava-jato.html', import.meta.url).pathname); await o.waitForFunction(() => D?.os?.length > 50); fs.writeFileSync(cop, await o.evaluate(() => JSON.stringify(D)));
  await d.evaluate(() => ir('ajustes')); await d.setInputFiles('#rest', cop); await d.click('.sheet button:has-text("Restaurar")'); await d.waitForTimeout(500); await d.waitForFunction(() => !FILA.length && !ocupado, null, { timeout: 15000 });
  const resumo = p => p.evaluate(() => { const [x, y] = periodo('mes'), r = dre(x, y); return [D.os.length, D.clientes.length, D.lanc.length, r.fat, r.luc, D.estoque.map(e => e.qtd).join(), D.servicos.map(s => s.id).join(), D.msgs.map(s => s.id).join(), gaveta()].join('|'); });
  const e1 = await resumo(o), e2 = await resumo(d); A('importa cópia', e1 === e2, e1 + '\n' + e2);
  const d2 = await cel('dono2', { width: 1440, height: 900 }); await entra(d2, 'dono', '1234'); await d2.waitForFunction(() => D?.os?.length > 50 && $('entry').style.display === 'none'); A('outro aparelho igual', await resumo(d2) === e1, await resumo(d2)); await d2.waitForTimeout(300); await d2.screenshot({ path: OUT + '/w-pc.png' });
  A('nada pendente ao abrir', await d2.evaluate(() => { const n = diferenca(); return n.ops.length === 0; }));
  // zerar limpa em todos
  await d.evaluate(() => { zerar(); }); await d.click('.sheet button:has-text("Apagar tudo")'); await quieto(d); await sinc(d2); A('zerar em todos', await d2.evaluate(() => D.os.length === 0 && D.servicos.length === 6));
  // bloquear derruba
  await d.evaluate(() => acessos()); await d.waitForSelector('.sheet .row:has-text("zeca")'); await d.click('.sheet .row:has-text("zeca") button'); await d.click('text=Bloquear acesso'); await d.waitForSelector('text=(bloqueado)'); await l.evaluate(() => sincronizar()); await l.waitForSelector('#lg-pin'); A('bloqueado sai e limpa', await l.evaluate(() => !localStorage.getItem('lavajato-nuvem-dados')));
  await d.evaluate(() => { closeM(); entrada(); }); await d.click('.sheet >> text=Sair'); await d.waitForSelector('#lg-pin'); A('sair', await d.evaluate(() => !CX));
} catch (e) { bad++; console.log('ERRO', e.message.slice(0, 500)); }
console.log('navegador ok', ok, 'falhas', bad); await b.close(); process.exit(bad ? 1 : 0);

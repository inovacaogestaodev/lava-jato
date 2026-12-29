// Precisa de DATABASE_URL apontando para um banco de TESTE.
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
process.env.AUTH_SECRET ||= 'x'.repeat(40); process.env.ADMIN_KEY ||= 'a'.repeat(32);
const { default: handler } = await import('../api/index.js');
const { getPool, query } = await import('../api/_lib/db.js');
const log = console.log; console.log = () => {};
let srv, url, T = {}, cod = 'T' + Date.now().toString(36).toUpperCase(), n = 0;
const call = async (m, p, b, tk, h = {}) => { const r = await fetch(url + p, { method: m, headers: { 'content-type': 'application/json', ...(tk ? { authorization: 'Bearer ' + tk } : {}), ...h }, body: b && JSON.stringify(b) }); return { s: r.status, j: await r.json() }; };
const lote = (tk, ...ops) => call('POST', '/api/dados', { id: 'lote' + Date.now() + n++, ops }, tk);
const ver = async (tk, d = 0) => (await call('GET', '/api/dados?desde=' + d, null, tk)).j;
const um = async (tk, c, id) => (await ver(tk)).l.find(x => x.c === c && x.id === id)?.d;
const OS = (num, x = {}) => ({ num, vei: 'v1', itens: [{ s: 's1', nome: 'Simples', valor: 50 }], desc: 0, total: 50, func: 'f1', criado: 1, prev: 2, quando: null, etapa: 'fila', ts: { fila: 1 }, marcas: [], obj: '', fotos: [], obs: '', leva: '', custo: 0, com: 0, pago: null, ...x });
before(async () => {
  await query(fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
  srv = http.createServer(handler).listen(0); url = 'http://127.0.0.1:' + srv.address().port;
  for (const c of [cod, cod + 'B']) assert.equal((await call('POST', '/api/admin/lojas', { codigo: c, nome: 'Teste', dono: { nome: 'D', login: 'dono', pin: '1234' } }, null, { 'x-admin-key': process.env.ADMIN_KEY })).s, 200);
  const ent = async (l, pin, c = cod) => (await call('POST', '/api/entrar', { codigo: c, login: l, pin })).j.token;
  T.dono = await ent('dono', '1234'); T.outra = await ent('dono', '1234', cod + 'B');
  for (const p of ['atendente', 'lavador']) { await call('POST', '/api/usuarios', { nome: p, login: p, pin: '4321', papel: p }, T.dono); T[p] = await ent(p, '4321'); }
  const r = await lote(T.dono,
    { c: 'cfg', id: 'emp', novo: true, set: { nome: 'Teste', debito: 1.5 } }, { c: 'equipe', id: 'f1', novo: true, set: { nome: 'Zé', com: 20 } },
    { c: 'servicos', id: 's1', novo: true, set: { nome: 'Simples', min: 30, p: [50, 50, 50, 50, 50, 50], ins: [['e1', 100]] } },
    { c: 'estoque', id: 'e1', novo: true, set: { nome: 'Shampoo', emoji: '🧴', un: 'ml', qtd: 1000, min: 1, custo: .02 } },
    { c: 'clientes', id: 'c1', novo: true, set: { nome: 'Ana', tel: '11999', selos: 0, obs: '' } }, { c: 'veiculos', id: 'v1', novo: true, set: { cli: 'c1', placa: 'ABC1D23', nome: 'T-Cross', mod: 'tcross', cor: '#c62330' } },
    { c: 'os', id: 'o1', novo: true, set: OS(1) }, { c: 'lanc', id: 'l1', novo: true, set: { tipo: 'e', cat: 'Outras entradas', desc: 'x', valor: 10, forma: 'pix', taxa: 0, em: 1 } });
  assert.deepEqual(r, { s: 200, j: { ok: true } });
});
after(async () => { console.log = log; await query('delete from lojas where codigo = any($1)', [[cod, cod + 'B']]); srv.close(); await getPool().end(); });

test('sem login, token falso e admin sem chave são recusados', async () => {
  assert.equal((await call('GET', '/api/dados')).s, 401); assert.equal((await call('GET', '/api/dados', null, T.dono.slice(0, -3) + 'abc')).s, 401);
  assert.equal((await call('POST', '/api/admin/lojas', { codigo: 'XXXX' })).s, 403);
});
test('uma empresa não vê nem altera a outra', async () => {
  assert.equal((await ver(T.outra)).l.length, 0);
  assert.equal((await lote(T.outra, { c: 'clientes', id: 'c1', set: { nome: 'Invadido' } })).s, 409);
  assert.equal((await um(T.dono, 'clientes', 'c1')).nome, 'Ana');
  const us = (await call('GET', '/api/usuarios', null, T.dono)).j[1];
  assert.equal((await call('PATCH', '/api/usuarios/' + us.id, { ativo: false }, T.outra)).s, 404);
  await call('POST', '/api/fotos', { id: 'ft1', dados: 'data:image/jpeg;base64,AAAA' }, T.dono);
  assert.equal((await call('GET', '/api/fotos/ft1', null, T.outra)).s, 404); assert.equal((await call('GET', '/api/fotos/ft1', null, T.dono)).s, 200);
});
test('lavador não recebe valores, telefone nem financeiro', async () => {
  const { l } = await ver(T.lavador), t = JSON.stringify(l);
  assert.ok(!l.some(x => ['lanc', 'contas', 'fechamentos', 'msgs', 'planos'].includes(x.c))); assert.ok(!t.includes('11999'));
  const o = l.find(x => x.c === 'os').d; assert.equal(o.total + o.itens[0].valor, 0);
  assert.deepEqual(l.find(x => x.c === 'servicos').d.p, [0, 0, 0, 0, 0, 0]); assert.equal(l.find(x => x.c === 'estoque').d.custo, 0);
});
test('cada perfil só muda o que pode', async () => {
  const s = async (p, op) => (await lote(T[p], op)).s;
  assert.equal(await s('lavador', { c: 'os', id: 'o1', set: { total: 1 }, sit: 'fila,false,false,false' }), 403);
  assert.equal(await s('lavador', { c: 'os', id: 'o1', set: { etapa: 'entregue' }, sit: 'fila,false,false,false' }), 403);
  assert.equal(await s('lavador', { c: 'estoque', id: 'e1', inc: { qtd: 500 } }), 403);
  assert.equal(await s('lavador', { c: 'servicos', id: 's1', set: { p: [1] } }), 403);
  assert.equal(await s('atendente', { c: 'lanc', id: 'l1', del: true }), 403);
  assert.equal(await s('atendente', { c: 'lanc', id: 'l1', novo: true, set: { tipo: 'e', cat: 'Energia', desc: '', valor: 0, forma: 'pix', taxa: 0, em: 1 } }), 403);
  assert.equal(await s('atendente', { c: 'servicos', id: 's1', del: true }), 403);
  assert.equal(await s('atendente', { c: 'cfg', id: 'emp', set: { nome: 'x' } }), 403);
  assert.equal((await call('GET', '/api/usuarios', null, T.atendente)).s, 403);
});
test('valor fora do formato é recusado', async () => {
  const s = async op => (await lote(T.dono, op)).s;
  assert.equal(await s({ c: 'clientes', id: "x');alert(1)//", novo: true, set: { nome: 'a', tel: '' } }), 400);
  assert.equal(await s({ c: 'veiculos', id: 'v1', set: { cor: 'red"onload=' } }), 400);
  assert.equal(await s({ c: 'os', id: 'o1', set: { num: '<b>' } }), 400); assert.equal(await s({ c: 'cfg', id: 'constructor', set: {} }), 400);
  assert.equal(await s({ c: 'os', id: 'o1', set: { total: null }, sit: 'fila,false,false,false' }), 400);
  assert.equal(await s({ c: 'clientes', id: 'c9', novo: true, set: { nome: 'a' } }), 400);
});
test('dois celulares ao mesmo tempo: estoque soma, etapa não anda duas vezes, reenvio não duplica', async () => {
  const lavar = tk => lote(tk, { c: 'os', id: 'o1', set: { etapa: 'lavando', baixou: true, ts: { fila: 1, lavando: 2 } }, sit: 'fila,false,false,false' }, { c: 'estoque', id: 'e1', inc: { qtd: -100 } });
  const r = await Promise.all([lavar(T.lavador), lavar(T.atendente)]); assert.deepEqual(r.map(x => x.s).sort(), [200, 409]);
  assert.equal((await um(T.dono, 'estoque', 'e1')).qtd, 900);
  assert.equal((await um(T.dono, 'os', 'o1')).custo, 2);
  await Promise.all([1, 2, 3, 4].map(() => lote(T.dono, { c: 'estoque', id: 'e1', inc: { qtd: -10 } }))); assert.equal((await um(T.dono, 'estoque', 'e1')).qtd, 860);
  const b = { id: 'repetido1', ops: [{ c: 'estoque', id: 'e1', inc: { qtd: -10 } }] };
  await Promise.all([call('POST', '/api/dados', b, T.dono), call('POST', '/api/dados', b, T.dono)]); assert.equal((await um(T.dono, 'estoque', 'e1')).qtd, 850);
});
test('receber: comissão calculada no servidor e segundo recebimento recusado', async () => {
  const pagar = i => lote(T.atendente, { c: 'os', id: 'o1', set: { pago: { forma: 'pix', em: 5 }, com: 999 }, sit: 'lavando,false,false,false' }, { c: 'lanc', id: 'p' + i, novo: true, set: { tipo: 'e', cat: 'Serviço', desc: '', valor: 50, forma: 'pix', taxa: 0, em: 5, os: 'o1' } });
  const r = await Promise.all([pagar(1), pagar(2)]); assert.deepEqual(r.map(x => x.s).sort(), [200, 409]);
  assert.equal((await um(T.dono, 'os', 'o1')).com, 10); assert.equal((await um(T.atendente, 'os', 'o1')).com, 0);
  assert.equal((await ver(T.dono)).l.filter(x => x.c === 'lanc' && x.d.os === 'o1').length, 1);
});
test('número de ordem repetido é trocado; busca só traz o que mudou e o que foi apagado', async () => {
  const { rev } = await ver(T.dono);
  await Promise.all([lote(T.dono, { c: 'os', id: 'n1', novo: true, set: OS(2) }), lote(T.atendente, { c: 'os', id: 'n2', novo: true, set: OS(2) })]);
  const d = await ver(T.dono, rev); assert.deepEqual(d.l.map(x => x.d.num).sort(), [2, 3]); assert.equal(d.l.length, 2);
  await lote(T.dono, { c: 'lanc', id: 'l1', del: true }); const e = await ver(T.dono, d.rev); assert.deepEqual(e.l.map(x => [x.id, x.d]), [['l1', null]]);
});
test('caixa: abre na primeira vez, e só uma vez', async () => {
  const abre = em => lote(T.atendente, { c: 'cfg', id: 'caixa', set: { v: { em, fundo: 100 } }, sit: '0' });
  assert.deepEqual((await Promise.all([abre(5), abre(6)])).map(x => x.s).sort(), [200, 409]);
  assert.equal((await lote(T.atendente, { c: 'cfg', id: 'caixa', set: { v: null }, sit: String((await um(T.dono, 'cfg', 'caixa')).v.em) }, { c: 'fechamentos', id: 'fx', novo: true, set: { em: 9, esp: 100, cont: 100, dif: 0 } })).s, 200);
});
test('PIN: bloqueia após 5 erros, trocar derruba o acesso antigo, dono não se bloqueia', async () => {
  const ent = pin => call('POST', '/api/entrar', { codigo: cod, login: 'lavador', pin });
  await Promise.all([...Array(10)].map(() => ent('0000'))); assert.match((await ent('4321')).j.erro, /15 minutos/);
  const us = (await call('GET', '/api/usuarios', null, T.dono)).j, lav = us.find(x => x.login === 'lavador');
  assert.equal((await call('PATCH', '/api/usuarios/' + lav.id, { pin: '5555' }, T.dono)).s, 200);
  assert.equal((await call('GET', '/api/dados', null, T.lavador)).s, 401); assert.equal((await ent('5555')).s, 200);
  assert.equal((await call('PATCH', '/api/usuarios/' + us.find(x => x.login === 'dono').id, { papel: 'lavador' }, T.dono)).s, 400);
  const r = await call('POST', '/api/pin', { atual: '1234', novo: '9876' }, T.dono); assert.equal((await call('GET', '/api/dados', null, T.dono)).s, 401); assert.equal((await call('GET', '/api/dados', null, r.j.token)).s, 200); T.dono = r.j.token;
});

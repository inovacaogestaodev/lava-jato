import { query, tx } from './db.js';
import { bad, conflict, notFound, unauthorized, v } from './http.js';
import { hashPin, checkPin, signToken, requireDono } from './auth.js';
import { validar, permitir, mascara, situacao, precisaSituacao, VE, SOMA } from './regras.js';

const PIN = /^\d{4,8}$/, LOGIN = /^[a-z0-9._-]{2,30}$/, CODIGO = /^[A-Z0-9]{4,20}$/, PAPEIS = ['dono', 'atendente', 'lavador'];
const r2 = x => Math.round((+x || 0) * 100) / 100;
const pinOk = p => { if (typeof p !== 'string' || !PIN.test(p)) throw bad('O PIN deve ter de 4 a 8 números'); return p; };
const loginOk = x => { const l = v.str(x, 'Usuário', { min: 2, max: 30 }).toLowerCase(); if (!LOGIN.test(l)) throw bad('Usuário: use letras sem acento, números, ponto ou traço'); return l; };

/* ---------- acesso ---------- */
export async function login(body) {
  const codigo = v.str(body.codigo, 'Código', { min: 1, max: 20 }).toUpperCase();
  const lg = v.str(body.login, 'Usuário', { min: 1, max: 30 }).toLowerCase();
  const pin = v.str(body.pin, 'PIN', { min: 1, max: 8 });
  const erro = () => unauthorized('Código, usuário ou PIN incorretos');
  // reserva a tentativa antes de conferir o PIN: pedidos em paralelo não furam o limite
  const { rows: [u] } = await query(
    `update usuarios u set falhas_login = case when u.bloqueado_ate <= now() then 1 else u.falhas_login + 1 end,
            bloqueado_ate = case when u.bloqueado_ate <= now() then null when u.falhas_login + 1 >= 5 then now() + interval '15 minutes' end
       from lojas l where l.id = u.loja_id and l.codigo = $1 and u.login = $2 and u.ativo and l.ativa and (u.bloqueado_ate is null or u.bloqueado_ate <= now())
     returning u.id, u.pin_hash, u.versao, u.loja_id`, [codigo, lg]);
  if (!u) {
    checkPin(pin, 'scrypt$AAAAAAAAAAAAAAAAAAAAAA==$' + 'A'.repeat(43) + '=');
    const { rows: [b] } = await query(`select 1 from usuarios u join lojas l on l.id = u.loja_id where l.codigo = $1 and u.login = $2 and u.bloqueado_ate > now()`, [codigo, lg]);
    throw b ? unauthorized('Muitas tentativas. Espere 15 minutos.') : erro();
  }
  if (!checkPin(pin, u.pin_hash)) throw erro();
  await query('update usuarios set falhas_login = 0, bloqueado_ate = null where id = $1', [u.id]);
  return { token: signToken({ usuarioId: u.id, lojaId: u.loja_id, versao: u.versao }) };
}
export const eu = u => ({ id: u.id, nome: u.nome, login: u.login, papel: u.papel, loja: u.loja_nome, codigo: u.codigo });
export async function trocarPin(user, body) {
  const novo = pinOk(body.novo);
  const { rows: [u] } = await query('select pin_hash from usuarios where id = $1', [user.id]);
  if (!checkPin(v.str(body.atual, 'PIN atual', { max: 8 }), u.pin_hash)) throw bad('PIN atual incorreto');
  const { rows: [n] } = await query('update usuarios set pin_hash = $1, versao = versao + 1 where id = $2 returning versao', [hashPin(novo), user.id]);
  return { token: signToken({ usuarioId: user.id, lojaId: user.loja_id, versao: n.versao }) };
}
export async function listarUsuarios(user) {
  requireDono(user);
  return (await query('select id, nome, login, papel, ativo from usuarios where loja_id = $1 order by ativo desc, criado_em', [user.loja_id])).rows;
}
export async function criarUsuario(user, body) {
  requireDono(user);
  try {
    return (await query(`insert into usuarios (loja_id, nome, login, pin_hash, papel) values ($1,$2,$3,$4,$5) returning id, nome, login, papel, ativo`,
      [user.loja_id, v.str(body.nome, 'Nome', { min: 1, max: 60 }), loginOk(body.login), hashPin(pinOk(body.pin)), v.oneOf(body.papel, 'Perfil', PAPEIS)])).rows[0];
  } catch (e) { if (e.code === '23505') throw conflict('Já existe alguém com esse usuário'); throw e; }
}
export async function mudarUsuario(user, id, body) {
  requireDono(user); v.uuid(id, 'Usuário');
  const papel = body.papel === undefined ? null : v.oneOf(body.papel, 'Perfil', PAPEIS), ativo = v.bool(body.ativo, 'Ativo', null);
  const nome = body.nome === undefined ? null : v.str(body.nome, 'Nome', { min: 1, max: 60 }), pin = body.pin ? hashPin(pinOk(body.pin)) : null;
  if (id === user.id && (ativo === false || (papel && papel !== 'dono'))) throw bad('Você não pode tirar o seu próprio acesso de dono');
  const { rows: [u] } = await query(
    `update usuarios set nome = coalesce($3, nome), papel = coalesce($4, papel), ativo = coalesce($5, ativo), pin_hash = coalesce($6, pin_hash),
            versao = versao + case when $6::text is not null or $5 = false then 1 else 0 end,
            falhas_login = case when $6::text is not null then 0 else falhas_login end, bloqueado_ate = case when $6::text is not null then null else bloqueado_ate end
      where id = $1 and loja_id = $2 returning id, nome, login, papel, ativo`, [id, user.loja_id, nome, papel, ativo, pin]);
  if (!u) throw notFound();
  return u;
}
export async function criarLoja(body) {
  const codigo = v.str(body.codigo, 'Código', { min: 4, max: 20 }).toUpperCase(), d = body.dono || {};
  if (!CODIGO.test(codigo)) throw bad('Código: 4 a 20 letras e números, sem espaço');
  const val = [v.str(d.nome, 'Nome do dono', { min: 1, max: 60 }), loginOk(d.login), hashPin(pinOk(d.pin))], nome = v.str(body.nome, 'Nome', { min: 1, max: 80 });
  return tx(async c => {
    let l;
    try { ({ rows: [l] } = await c.query('insert into lojas (codigo, nome) values ($1,$2) returning id, codigo, nome', [codigo, nome])); }
    catch (e) { if (e.code === '23505') throw conflict('Já existe um lava-jato com esse código'); throw e; }
    await c.query(`insert into usuarios (loja_id, nome, login, pin_hash, papel) values ($1,$2,$3,$4,'dono')`, [l.id, ...val]);
    return l;
  });
}

/* ---------- dados ---------- */
const PAG = 1500;
export async function buscar(user, q) {
  const desde = v.int(q.desde, 'desde', { min: 0, max: Number.MAX_SAFE_INTEGER, def: 0 });
  const { rows } = await query(
    `select col, id, dados, rev, ord, apagado from registros where loja_id = $1 and rev > $2 and col = any($3) and ($4 or not apagado) order by rev limit ${PAG}`,
    [user.loja_id, desde, VE[user.papel], q.tudo !== '1']);
  const l = [];
  for (const r of rows) {
    const d = r.apagado ? null : mascara(user.papel, r.col, r.id, r.dados);
    if (d || r.apagado) l.push({ c: r.col, id: r.id, o: r.ord, d });
  }
  return { eu: eu(user), l, rev: rows.length ? rows.at(-1).rev : desde, mais: rows.length === PAG };
}

export async function gravar(user, body) {
  const lote = v.str(body.id, 'Envio', { min: 6, max: 40 }), ops = body.ops;
  if (!Array.isArray(ops) || !ops.length || ops.length > 400) throw bad('Envio vazio ou grande demais');
  ops.forEach(validar);
  if (new Set(ops.map(o => o.c + '/' + o.id)).size !== ops.length) throw bad('Registro repetido no envio');
  return tx(async c => {
    const { rows: [loja] } = await c.query('select rev from lojas where id = $1 for update', [user.loja_id]); // um envio por vez em cada loja
    if (!(await c.query('insert into lotes (loja_id, id) values ($1,$2) on conflict do nothing', [user.loja_id, lote])).rowCount) return { ok: true, repetida: true };
    const { rows } = await c.query('select r.col, r.id, r.dados, r.ord, r.apagado from registros r join unnest($2::text[], $3::text[]) as x(col, id) on r.col = x.col and r.id = x.id where r.loja_id = $1',
      [user.loja_id, ops.map(o => o.c), ops.map(o => o.id)]);
    const tem = new Map(rows.map(r => [r.col + '/' + r.id, r])), sai = [];
    let rev = loja.rev, maxNum = null, custos = null;
    for (const op of ops) {
      const r = tem.get(op.c + '/' + op.id), atual = r && !r.apagado ? r : null;
      permitir(user.papel, op, atual);
      if (op.c === 'cfg' && !atual) { if (precisaSituacao(op) && op.sit !== '0') throw conflict('Outro aparelho já mexeu nisso. Já atualizei a tela, confira.', 'mudou'); op.novo = true; }
      if (!op.novo && !atual) { if (op.del || (op.inc && !op.set)) continue; throw conflict('Outro aparelho apagou isso. Já atualizei a tela.', 'mudou'); }
      if (precisaSituacao(op) && op.sit !== situacao(op.c, atual.dados)) throw conflict('Outro aparelho já mexeu nisso. Já atualizei a tela, confira.', 'mudou');
      if (op.del) { sai.push({ col: op.c, id: op.id, dados: {}, rev: ++rev, ord: r.ord, apagado: true }); continue; }
      const d = op.novo ? {} : { ...atual.dados };
      for (const [k, x] of Object.entries(op.set || {})) if (x === null && !['pago', 'plano', 'quando', 'v'].includes(k)) delete d[k]; else d[k] = x;
      for (const [k, x] of Object.entries(op.inc || {})) d[k] = r2((d[k] || 0) + x);
      if (op.c === 'clientes' && d.selos < 0) d.selos = 0;
      if (op.c === 'os') {
        if (op.novo) {
          d.custo ??= 0; d.com ??= 0; d.pago ??= null;
          if (maxNum === null) maxNum = (await c.query(`select coalesce(max((dados->>'num')::numeric), 0) as m, coalesce(array_agg((dados->>'num')::numeric), '{}') as l from registros where loja_id = $1 and col = 'os' and not apagado and id <> all($2)`, [user.loja_id, ops.filter(o => o.c === 'os').map(o => o.id)])).rows[0];
          const usados = maxNum.s ||= new Set(maxNum.l.map(Number));
          if (usados.has(d.num)) d.num = Number(maxNum.m) + 1;
          usados.add(d.num); maxNum.m = Math.max(Number(maxNum.m), d.num);
        }
        if (user.papel !== 'dono') { // custo e comissão não chegam a estes perfis: quem calcula é o servidor
          const antes = atual?.dados || {};
          d.com = antes.com || 0; d.custo = antes.custo || 0;
          if (d.baixou && !antes.baixou) {
            custos ||= Object.groupBy((await c.query(`select col, id, dados from registros where loja_id = $1 and col in ('servicos','estoque') and not apagado`, [user.loja_id])).rows, x => x.col);
            const ach = (col, id) => custos[col]?.find(x => x.id === id)?.dados;
            d.custo = r2(d.itens.reduce((s, i) => s + (ach('servicos', i.s)?.ins || []).reduce((a, [e, q]) => a + q * (ach('estoque', e)?.custo || 0), 0), 0));
          }
          if (!d.pago) d.com = 0;
          else if (!antes.pago) {
            const f = d.func && (await c.query(`select (dados->>'com')::numeric as com from registros where loja_id = $1 and col = 'equipe' and id = $2`, [user.loja_id, d.func])).rows[0];
            d.com = r2(d.total * (f?.com || 0) / 100);
          }
        }
      }
      if (op.c === 'movs' && d.tipo === 'perda' && user.papel === 'lavador') {
        const p = (await c.query(`select (dados->>'custo')::numeric as c from registros where loja_id = $1 and col = 'estoque' and id = $2`, [user.loja_id, d.e])).rows[0];
        d.valor = r2(-d.qtd * (p?.c || 0));
      }
      ++rev;
      sai.push({ col: op.c, id: op.id, dados: d, rev, ord: atual ? r.ord : rev, apagado: false });
    }
    if (sai.length) {
      await c.query(`insert into registros (loja_id, col, id, dados, rev, ord, apagado, por)
        select $1, x.col, x.id, x.dados, x.rev, x.ord, x.apagado, $3 from jsonb_to_recordset($2::jsonb) as x(col text, id text, dados jsonb, rev bigint, ord bigint, apagado boolean)
        on conflict (loja_id, col, id) do update set dados = excluded.dados, rev = excluded.rev, ord = excluded.ord, apagado = excluded.apagado, por = excluded.por, em = now()`,
        [user.loja_id, JSON.stringify(sai), user.id]);
      await c.query('update lojas set rev = $2 where id = $1', [user.loja_id, rev]);
    }
    if (Math.random() < .01) await c.query(`delete from lotes where loja_id = $1 and em < now() - interval '60 days'`, [user.loja_id]);
    return { ok: true };
  });
}

/* ---------- fotos ---------- */
export async function guardarFoto(user, body) {
  if (user.papel === 'lavador') throw bad('Seu perfil não envia fotos');
  if (typeof body.id !== 'string' || !/^[A-Za-z0-9]{1,40}$/.test(body.id)) throw bad('Foto inválida');
  if (typeof body.dados !== 'string' || body.dados.length > 700_000 || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(body.dados)) throw bad('Foto inválida ou grande demais');
  await query('insert into fotos (loja_id, id, dados) values ($1,$2,$3) on conflict do nothing', [user.loja_id, body.id, body.dados]);
  return { ok: true };
}
export async function verFoto(user, id) {
  const { rows: [f] } = await query('select dados from fotos where loja_id = $1 and id = $2', [user.loja_id, id]);
  if (!f) throw notFound('Foto não encontrada');
  return f;
}

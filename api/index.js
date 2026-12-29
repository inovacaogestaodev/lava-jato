// Lava-jato — API (uma única Vercel Function com roteador interno)
import crypto from 'node:crypto';
import { query } from './_lib/db.js';
import { HttpError, send, readJson, notFound } from './_lib/http.js';
import { requireAuth, checkAdminKey } from './_lib/auth.js';
import * as s from './_lib/servico.js';

// [método, padrão, handler(ctx), precisa de login?]
const routes = [
  ['GET',   '/health',       async () => { await query('select 1'); return { ok: true }; }, false],
  ['POST',  '/entrar',       ({ body }) => s.login(body), false],
  ['POST',  '/admin/lojas',  ({ req, body }) => { checkAdminKey(req); return s.criarLoja(body); }, false],
  ['POST',  '/pin',          ({ user, body }) => s.trocarPin(user, body)],
  ['GET',   '/usuarios',     ({ user }) => s.listarUsuarios(user)],
  ['POST',  '/usuarios',     ({ user, body }) => s.criarUsuario(user, body)],
  ['PATCH', '/usuarios/:id', ({ user, params, body }) => s.mudarUsuario(user, params.id, body)],
  ['GET',   '/dados',        ({ user, q }) => s.buscar(user, q)],
  ['POST',  '/dados',        ({ user, body }) => s.gravar(user, body)],
  ['POST',  '/fotos',        ({ user, body }) => s.guardarFoto(user, body)],
  ['GET',   '/fotos/:id',    ({ user, params }) => s.verFoto(user, params.id)],
].map(([method, pattern, fn, auth = true]) => {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  return { method, re, keys, fn, auth };
});

function match(method, path) {
  let pathOk = false;
  for (const r of routes) {
    const m = r.re.exec(path);
    if (!m) continue;
    pathOk = true;
    if (r.method === method) return { r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
  }
  return pathOk ? 'method' : null;
}

export default async function handler(req, res) {
  const t0 = Date.now();
  const rid = crypto.randomUUID().slice(0, 8);
  const url = new URL(req.url, 'http://x');
  const path = url.pathname.replace(/^\/api/, '') || '/';
  let status = 500, userId;
  try {
    if (req.method === 'OPTIONS') { status = 204; return send(res, 204); }
    const found = match(req.method, path);
    if (found === 'method') throw new HttpError(405, 'Método não permitido', 'metodo');
    if (!found) throw notFound('Rota não encontrada');
    const ctx = { req, params: found.params, q: Object.fromEntries(url.searchParams) };
    if (['POST', 'PATCH', 'PUT'].includes(req.method)) { ctx.body = await readJson(req); if (!ctx.body || typeof ctx.body !== 'object') ctx.body = {}; }
    if (found.r.auth) { ctx.user = await requireAuth(req, query); userId = ctx.user.id; }
    const out = await found.r.fn(ctx);
    status = 200;
    send(res, status, out);
  } catch (e) {
    if (e instanceof HttpError) { status = e.status; send(res, status, { erro: e.message, codigo: e.code }); }
    else if (e && e.code === '23514') { status = 400; send(res, 400, { erro: 'Valor inválido para o banco', codigo: 'restricao' }); }
    else {
      status = 500;
      console.error(JSON.stringify({ level: 'error', rid, path, method: req.method, err: e?.message, stack: e?.stack?.split('\n').slice(0, 4).join(' | ') }));
      send(res, 500, { erro: 'Erro interno. Tente de novo.', codigo: 'interno', rid });
    }
  } finally {
    console.log(JSON.stringify({ level: 'info', rid, method: req.method, path, status, ms: Date.now() - t0, user: userId }));
  }
}

// Formato aceito de cada registro e o que cada perfil pode ver e mudar.
// Os valores entram no HTML do app, por isso nada fora do formato é gravado.
import { bad, forbidden } from './http.js';

const ID = /^[A-Za-z0-9]{1,40}$/;
const num = x => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e14;
const nul = f => x => x === null || f(x);
const txt = (max = 200, min = 0) => x => typeof x === 'string' && x.length <= max && x.length >= min;
const bool = x => typeof x === 'boolean';
const id = x => typeof x === 'string' && ID.test(x);
const idv = x => x === null || x === '' || id(x);
const um = (...l) => x => l.includes(x);
const lista = (f, max = 60) => x => Array.isArray(x) && x.length <= max && x.every(f);
const obj = s => x => x && typeof x === 'object' && !Array.isArray(x) && Object.entries(x).every(([k, v]) => Object.hasOwn(s, k) && s[k](v));

export const ETAPAS = ['agendado', 'fila', 'lavando', 'secagem', 'acabamento', 'pronto', 'entregue'];
const FORMAS = ['dinheiro', 'pix', 'debito', 'credito'];
const MODS = ['hatch', 'mini', 'sedan', 'perua', 'tcross', 'suv', 'dupla', 'picape', 'van', 'caminhao', 'moto', 'scooter'];

export const FORMATO = {
  servicos: { nome: txt(80, 1), min: num, p: lista(num, 6), extra: bool, ins: lista(i => Array.isArray(i) && i.length === 2 && id(i[0]) && num(i[1]), 200) },
  estoque: { nome: txt(80, 1), emoji: txt(12), un: um('ml', 'g', 'un'), qtd: num, min: num, custo: num },
  planos: { nome: txt(80, 1), valor: num, lav: num },
  msgs: { nome: txt(80, 1), emoji: txt(12), texto: txt(2000, 1) },
  clientes: { nome: txt(120, 1), tel: txt(40), selos: num, obs: txt(1000), plano: nul(obj({ id, ini: num, vence: num, usadas: num })) },
  veiculos: { cli: id, placa: x => typeof x === 'string' && /^[A-Z0-9]{0,7}$/.test(x), nome: txt(80, 1), mod: um(...MODS), cor: x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x) },
  os: {
    num, vei: id, itens: lista(obj({ s: id, nome: txt(80), valor: num })), desc: num, total: num, func: idv, criado: num, prev: num, quando: nul(num),
    etapa: um(...ETAPAS), ts: obj(Object.fromEntries(ETAPAS.map(e => [e, num]))), marcas: lista(obj({ x: num, y: num, t: um('Risco', 'Amassado', 'Quebrado', 'Mancha') })),
    obj: txt(300), fotos: lista(x => typeof x === 'string' && /^f:[A-Za-z0-9]{1,40}$/.test(x), 4), obs: txt(1000), leva: txt(300), custo: num, com: num,
    pago: nul(obj({ forma: um(...FORMAS, 'fiado', 'plano', 'fidelidade'), em: num, recebido: num })), cancel: bool, baixou: bool,
  },
  lanc: { tipo: um('e', 's'), cat: txt(60, 1), desc: txt(200), valor: num, forma: um(...FORMAS), taxa: num, em: num, os: id, conta: id, func: id },
  contas: { desc: txt(200, 1), cat: txt(60), valor: num, venc: x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x), rec: bool, pago: nul(num), de: id, dia: num },
  movs: { e: id, tipo: um('uso', 'compra', 'perda', 'ajuste'), qtd: num, em: num, desc: txt(200), valor: num },
  equipe: { nome: txt(80, 1), com: num, off: bool },
  fechamentos: { em: num, esp: num, cont: num, dif: num },
};
const CFG = {
  emp: {
    nome: txt(80, 1), end: txt(200), tel: txt(40), abre: num, fecha: num, vagas: num, debito: num, credito: num, meta: num, fidelidade: bool, sumido: num,
    logo: nul(x => typeof x === 'string' && x.length < 900_000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x)),
    nomes: nul(obj(Object.fromEntries(ETAPAS.map(e => [e, txt(16, 1)])))), off: nul(lista(um('secagem', 'acabamento'), 2)),
  },
  caixa: { v: nul(obj({ em: num, fundo: num, por: txt(60) })) },
};
/** Campos somados em vez de trocados: dois celulares mexendo juntos não se atropelam. */
export const SOMA = { estoque: ['qtd'], clientes: ['selos'] };
export const COLS = [...Object.keys(FORMATO), 'cfg'];

export function validar(op) {
  if (!op || typeof op !== 'object' || !COLS.includes(op.c) || typeof op.id !== 'string' || !ID.test(op.id)) throw bad('Registro inválido');
  const f = op.c === 'cfg' ? (Object.hasOwn(CFG, op.id) && CFG[op.id]) : FORMATO[op.c];
  if (!f) throw bad('Configuração desconhecida');
  for (const p of ['set', 'inc']) if (op[p] !== undefined && (typeof op[p] !== 'object' || !op[p] || Array.isArray(op[p]))) throw bad('Registro inválido');
  for (const [k, v] of Object.entries(op.set || {})) {
    if (!Object.hasOwn(f, k)) throw bad(`Campo desconhecido: ${op.c}.${k}`.slice(0, 80));
    if (v === null && !op.novo && !OBRIG[op.c]?.includes(k)) continue; // campo limpo
    if (!f[k](v)) throw bad(`Valor inválido em ${op.c}.${k}`);
  }
  for (const [k, v] of Object.entries(op.inc || {})) if (!SOMA[op.c]?.includes(k) || !num(v)) throw bad('Soma inválida');
  if (op.novo && (OBRIG[op.c] || []).some(k => op.set?.[k] === undefined || op.set[k] === null)) throw bad(`Faltam dados em ${op.c}`);
}
const OBRIG = {
  servicos: ['nome', 'min', 'p', 'ins'], estoque: ['nome', 'emoji', 'un', 'qtd', 'min', 'custo'], planos: ['nome', 'valor', 'lav'], msgs: ['nome', 'emoji', 'texto'],
  clientes: ['nome', 'tel'], veiculos: ['cli', 'placa', 'nome', 'mod', 'cor'], os: ['num', 'vei', 'itens', 'total', 'criado', 'prev', 'etapa', 'ts', 'marcas', 'fotos'],
  lanc: ['tipo', 'cat', 'desc', 'valor', 'forma', 'taxa', 'em'], contas: ['desc', 'valor', 'venc'], movs: ['e', 'tipo', 'qtd', 'em', 'desc'], equipe: ['nome', 'com'], fechamentos: ['em', 'esp', 'cont', 'dif'],
};

/* ---------- o que cada perfil pode mudar ---------- */
const SO_DONO = ['Vale', 'Acerto de comissão', 'Retirada do dono'];
const so = (o, l) => Object.keys(o || {}).every(k => l.includes(k));
export function permitir(papel, op, atual) {
  if (papel === 'dono') return;
  const nao = () => { throw forbidden('Seu perfil não pode fazer essa mudança'); };
  if (papel === 'atendente') {
    if (op.c === 'cfg') { if (op.id !== 'caixa' || op.del) nao(); return; }
    if (['msgs', 'contas'].includes(op.c)) return;
    if (op.c === 'lanc') { if (op.del ? !atual?.dados.os : !op.novo || atual || SO_DONO.includes(op.set.cat)) nao(); return; }
    if (op.del) nao();
    if (['clientes', 'veiculos', 'os'].includes(op.c)) return;
    if (['movs', 'fechamentos'].includes(op.c)) { if (!op.novo || atual) nao(); return; }
    if (op.c === 'estoque') { if (op.novo || !so(op.set, ['custo'])) nao(); return; }
    return nao();
  }
  if (op.del) nao();
  if (op.c === 'os') {
    if (op.novo || op.inc || !so(op.set, ['etapa', 'ts', 'baixou', 'custo', 'criado', 'prev', 'quando'])) nao();
    if (op.set?.etapa === 'entregue' && !atual?.dados.pago) throw forbidden('Falta receber. Chame o atendente.');
    return;
  }
  if (op.c === 'estoque') { if (op.novo || !so(op.set, []) || (op.inc?.qtd ?? 0) > 0) nao(); return; }
  if (op.c === 'movs') { if (!op.novo || atual || !['uso', 'perda'].includes(op.set.tipo) || op.set.qtd > 0) nao(); return; }
  nao();
}

/* ---------- o que cada perfil pode ver ---------- */
export const VE = { dono: COLS, atendente: COLS, lavador: ['servicos', 'estoque', 'clientes', 'veiculos', 'os', 'movs', 'equipe', 'cfg'] };
export function mascara(papel, c, id, d) {
  if (papel === 'dono') return d;
  if (c === 'equipe') return { ...d, com: 0 };
  if (papel === 'atendente') return c === 'os' ? { ...d, com: 0, custo: 0 } : d;
  if (c === 'cfg') {
    if (id !== 'emp') return null;
    const { nome, abre, fecha, vagas, logo, nomes, off } = d;
    return JSON.parse(JSON.stringify({ nome, abre, fecha, vagas, logo, nomes, off, end: '', tel: '', debito: 0, credito: 0, meta: 10, fidelidade: false, sumido: 30 }));
  }
  if (c === 'servicos') return { ...d, p: d.p.map(() => 0) };
  if (c === 'estoque') return { ...d, custo: 0 };
  if (c === 'clientes') return { nome: d.nome, tel: '', obs: '', selos: 0 };
  if (c === 'movs') { const { valor, ...m } = d; return m; }
  if (c === 'os') return { ...d, itens: d.itens.map(i => ({ ...i, valor: 0 })), desc: 0, total: 0, com: 0, custo: 0, leva: d.leva ? 'Sim' : '', pago: d.pago ? { forma: 'pix', em: 1, ...(d.pago.recebido ? { recebido: 1 } : {}) } : null };
  return d;
}

/** Situação conferida antes de mexer: se outro aparelho já mudou, o envio inteiro é recusado. */
export function situacao(c, d) {
  if (c === 'os') return [d.etapa, !!d.pago, !!d.pago?.recebido, !!d.cancel].join();
  if (c === 'contas') return String(!!d.pago);
  if (c === 'cfg') return String(d.v?.em || 0);
  return '';
}
export const precisaSituacao = op => !op.novo && (op.c === 'os' ? ['etapa', 'pago', 'cancel', 'itens', 'total'].some(k => op.set && k in op.set) : op.c === 'contas' ? !!op.set && 'pago' in op.set : op.c === 'cfg' && op.id === 'caixa');

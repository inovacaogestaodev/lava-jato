-- Lava-jato: cada empresa é uma "loja". Os dados do app ficam em registros (um por item),
-- com rev crescente por loja para os celulares buscarem só o que mudou.
create table if not exists lojas (
  id        uuid primary key default gen_random_uuid(),
  codigo    text not null unique check (codigo ~ '^[A-Z0-9]{4,20}$'),
  nome      text not null check (length(nome) between 1 and 80),
  ativa     boolean not null default true,
  rev       bigint not null default 0,
  criado_em timestamptz not null default now()
);
create table if not exists usuarios (
  id            uuid primary key default gen_random_uuid(),
  loja_id       uuid not null references lojas(id) on delete cascade,
  nome          text not null check (length(nome) between 1 and 60),
  login         text not null check (login ~ '^[a-z0-9._-]{2,30}$'),
  pin_hash      text not null,
  papel         text not null check (papel in ('dono','atendente','lavador')),
  ativo         boolean not null default true,
  versao        int not null default 1,          -- muda com o PIN: derruba os acessos antigos
  falhas_login  int not null default 0,
  bloqueado_ate timestamptz,
  criado_em     timestamptz not null default now(),
  unique (loja_id, login)
);
create table if not exists registros (
  loja_id   uuid not null references lojas(id) on delete cascade,
  col       text not null check (col in ('servicos','estoque','planos','msgs','clientes','veiculos','os','lanc','contas','movs','equipe','fechamentos','cfg')),
  id        text not null check (id ~ '^[A-Za-z0-9]{1,40}$'),
  dados     jsonb not null check (jsonb_typeof(dados) = 'object'),
  rev       bigint not null,
  ord       bigint not null,                     -- ordem de criação
  apagado   boolean not null default false,
  por       uuid references usuarios(id) on delete set null,
  em        timestamptz not null default now(),
  primary key (loja_id, col, id)
);
create unique index if not exists registros_rev_idx on registros (loja_id, rev);
create table if not exists lotes (               -- envios já aplicados: repetir não duplica nada
  loja_id uuid not null references lojas(id) on delete cascade,
  id      text not null,
  em      timestamptz not null default now(),
  primary key (loja_id, id)
);
create table if not exists fotos (
  loja_id uuid not null references lojas(id) on delete cascade,
  id      text not null check (id ~ '^[A-Za-z0-9]{1,40}$'),
  dados   text not null check (length(dados) <= 700000),
  em      timestamptz not null default now(),
  primary key (loja_id, id)
);

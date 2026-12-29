# Lava-jato

Gestão de lava-jato: pátio, agenda, financeiro, gerencial, clientes e estoque.

- `src/`: telas. `cd src && python3 build.py` gera `public/index.html` (online) e `lava-jato.html` (arquivo único, sem nuvem).
- `api/`: servidor (login, dados, fotos). `db/schema.sql`: banco Postgres.
- Variáveis: `DATABASE_URL`, `AUTH_SECRET` (32+ caracteres), `ADMIN_KEY` (16+ caracteres, para criar um lava-jato em `POST /api/admin/lojas`).
- Testes: `npm test` com `DATABASE_URL` de um banco de teste; `node tests/navegador.mjs` com `node dev.js` rodando.

Publicação: `montar.sh` gera a saída para a Vercel.

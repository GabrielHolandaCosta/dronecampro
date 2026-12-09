# DroneCamPro

Site de fotografia com galerias organizadas por local e data. O visitante pode procurar fotos, selecionar imagens e consultar a compra pelo WhatsApp. O painel do fotógrafo permite enviar várias fotos, com marca d’água nas prévias.

> **Situação atual:** o pagamento online e a entrega automática das fotos ainda não estão integrados. Algumas fotos e datas exibidas na galeria fazem parte do conteúdo inicial do projeto.

## Estrutura principal

- `app/`: telas, painel e rotas do servidor.
- `public/`: imagens e favicon.
- `db/` e `drizzle/`: definição do banco e suas migrações.
- `components/`: componentes de interface, incluindo a troca de tema.
- `worker/`, `scripts/` e arquivos de configuração: execução e publicação no ambiente Cloudflare/Sites.
- `.openai/hosting.json`: identificação e recursos da hospedagem atual.

O projeto usa React, Vinext e Cloudflare Workers. Os dados das fotos são armazenados no D1; os arquivos ficam no R2. A versão publicada usa recursos próprios da hospedagem e não inclui os dados do banco nem as fotos enviadas no repositório.

## Desenvolvimento local

É necessário Node.js **22.13 ou superior**, npm e acesso às dependências do projeto.

```bash
npm ci
npm run dev
```

Abra o endereço informado no terminal. Para gerar e iniciar a versão compilada localmente:

```bash
npm run build
npm start
```

O painel e a galeria com dados reais precisam de D1, R2 e das configurações de autenticação disponíveis no ambiente em execução. Os dados locais são separados dos dados publicados. A compilação já foi verificada, mas o ambiente local usado no desenvolvimento apresentou falha ao iniciar o banco; o funcionamento completo do painel local ainda precisa ser validado.

### Banco de dados local

Depois de `npm run build`, as migrações podem ser aplicadas ao banco local, na ordem, usando o Wrangler incluído no projeto:

```bash
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_wild_bushwacker.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_shocking_juggernaut.sql
```

Aplique cada migração pendente uma vez. Esses comandos não alteram o banco publicado. Quando a estrutura do banco mudar, gere uma nova migração com `npm run db:generate` e mantenha as anteriores intactas.

## Acesso ao painel

O servidor usa as configurações `ADMIN_EMAIL`, `ADMIN_PASSWORD` e `SESSION_SECRET`. Na hospedagem, elas são armazenadas como segredos do ambiente; elas não são incluídas neste repositório. Não publique senhas, tokens, arquivos `.env` ou `.dev.vars` no GitHub. Use credenciais próprias e um segredo de sessão aleatório antes de disponibilizar o painel para uso real.

## Publicação e próximos passos

O site de teste está hospedado no Sites, com banco D1 e arquivos R2 associados. Alterações de código precisam ser compiladas e publicadas para aparecer no site; um envio ao GitHub, por si só, não atualiza essa hospedagem.

Para vendas automáticas, ainda é necessário integrar um provedor de pagamentos, confirmar o pagamento no servidor e implementar uma entrega segura dos arquivos originais. Antes de usar com clientes, também é necessário validar o painel, o envio em lote e o fluxo completo em um ambiente de teste.

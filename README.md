# Paulo Fotos

Vitrine de fotografia esportiva em português, com galeria de eventos, filtros por modalidade e número de atleta, favoritos, carrinho, descontos automáticos, checkout simulado por Pix/cartão, downloads e painel exclusivo do fotógrafo.

## Rodar localmente

Requer Node.js 22 ou superior. Não há dependências externas para instalar.

```sh
npm run dev
```

Abra http://127.0.0.1:4173. O painel local usa `fotografo@demo.local` e `demo-local`. Esses dados são apenas da prévia local. O acesso publicado usa os segredos configurados no Sites, sem a senha no repositório.

```sh
npm test
npm run build
```

O build gera um Worker ES Module em `dist/server/index.js`, com HTML, CSS e JavaScript incorporados. O painel de edição e as APIs compartilham a mesma origem.

## Painel do fotógrafo

“Área do fotógrafo” no rodapé permite entrar com e-mail e senha, criar galerias, editar título/data/cidade/modalidade/preço, publicar ou ocultar álbuns e enviar até 20 fotos por vez, cada uma com até 10 MB. A primeira foto vira a capa. Cada foto aceita números de atletas separados por vírgula. É possível trocar capas e personalizar nome da marca e biografia.

As fotos enviadas têm uma prévia reduzida com marca d’água gravada nos pixels. Os originais ficam em um caminho privado no R2 e só são entregues mediante o token de um pedido demonstrativo. Excluir uma foto ou galeria a retira da vitrine; os arquivos são preservados para downloads de pedidos anteriores.

## Persistência e acesso

- R2 `BUCKET`: catálogo com controle de versão, prévias, originais e pedidos demonstrativos.
- E-mail autorizado em `ADMIN_EMAIL`.
- Senha derivada com PBKDF2 SHA-256, 100 mil iterações, usando `ADMIN_SALT` e `ADMIN_PASSWORD_HASH`.
- Sessão assinada com `ADMIN_SESSION_SECRET`, validade de oito horas, cookie HttpOnly, Secure em HTTPS e SameSite=Strict.
- Operações de escrita verificam sessão, origem e versão do catálogo no servidor.
- Login limitado após cinco tentativas por IP em uma janela de 15 minutos.
- Carrinho, favoritos e recibos ficam apenas no navegador do visitante. A senha nunca é salva ali.
- `.local-data/` é exclusivo da prévia local e não é publicado.

## Demonstração e integração futura

**Nenhuma cobrança é feita.** O QR do Pix é ilustrativo e não é um código bancário. Os campos de cartão são fictícios e somente de leitura. Não se coletam dados de cartão. Não há envio de e-mails, reconhecimento facial ou login de clientes nesta versão.

O endpoint `POST /api/orders` confirma simulações explicitamente e calcula os totais no servidor. Antes de vender fotos reais, substitua a confirmação por um provedor de pagamentos com checkout/tokenização próprios, validação de webhook, idempotência e autorização do download apenas após o pagamento confirmado. Não conecte pagamentos reais deixando o endpoint de simulação ativo. Implemente a conta do comprador e recibos por e-mail se forem necessários.

Os dados iniciais são eventos fictícios, com fotos de exemplo do Unsplash. Eles não são trabalhos atribuídos ao fotógrafo. Troque-os pelo acervo autorizado do fotógrafo antes de abrir a loja.

## Referência de experiência

Pesquisa: [FAQ do Foco Radical](https://tteu.focoradical.com.br/site/faq) e [formas de pagamento e download](https://fotosnoparquecg.focoradical.com.br/site/faq). O projeto mantém a organização por evento e número, com decisões próprias: um preço por foto, desconto automático em qualquer combinação, checkout demonstrativo sem cadastro obrigatório, favoritos, downloads no site e ajuda contextual. Essas são escolhas deste projeto, e não afirmações de problemas medidos no concorrente.

## Validação

Testes automatizados cobrem autenticação, tentativas inválidas, proteção por origem, edição persistente, conflitos de versão, ocultação de galerias, cálculos de desconto, repetição idempotente de pedidos e autorização dos downloads. A jornada de Pix/cartão, download real de um arquivo, criação de galeria, upload e número de atleta também foram verificadas no navegador, incluindo layout móvel.

# Preparação para Netlify

Esta versão está em preparação: a compilação foi verificada, mas a conexão real do banco, do armazenamento e o envio de fotos ainda precisam de testes na Netlify antes de ser usada com clientes.

## Configuração necessária

1. Conecte esta branch a um projeto separado na Netlify; não substitua a hospedagem anterior até validar a nova versão.
2. Ative o Netlify Database para o projeto e aplique `netlify-schema.sql` ao banco de teste antes de usar o painel. O banco da Netlify é separado do banco anterior.
3. Configure como segredos do servidor `ADMIN_EMAIL`, `ADMIN_PASSWORD` e `SESSION_SECRET`. O segredo de sessão deve ser aleatório e exclusivo; não o coloque no GitHub.
4. A configuração em `netlify.toml` usa `npm run build:netlify`. O armazenamento de arquivos usa Netlify Blobs, com originais e prévias acessados somente pelo servidor.
5. Teste login, envio de imagens pequenas e de até 20 MB, falhas e reenvios, remoção, galeria e acesso aos originais antes de abrir o site para clientes.

O envio divide arquivos em partes de até 2 MB para respeitar o limite das funções. Partes de um envio interrompido podem permanecer no armazenamento até uma tentativa bem-sucedida; é necessário definir uma rotina de limpeza antes de produção. O pagamento e a entrega automática ainda não foram implementados. Nenhuma foto ou dado da hospedagem anterior é copiado automaticamente.

# Gerenciamento de tarefas — Artefact

Aplicação do desafio descrito em [CHALLENGE.md](./CHALLENGE.md): CRUD de tarefas com Next.js 15, React 19, TypeScript e tRPC 11. Interface em português, responsiva, com validação, feedback de operações e carregamento incremental.

## Executar

Requer Node.js 20.9 ou superior e npm. Não são necessários banco de dados, credenciais ou variáveis de ambiente.

```bash
npm ci
npm run dev
```

Acesse http://localhost:3000. A lista começa vazia; use **Nova tarefa** para adicionar registros.

Para executar em produção localmente:

```bash
npm run build
npm start
```

## Verificar

```bash
npm run typecheck
npm test
npm run build
npm run format:check
```

Os testes exercitam o router tRPC com armazenamento isolado: CRUD completo, título obrigatório, limites dos campos, identificadores inválidos, tarefas inexistentes e paginação durante inserções e exclusões.

Para os testes de navegador, instale o Chromium uma vez e use um build atualizado:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

Em Linux sem as bibliotecas de sistema necessárias, use `npx playwright install --with-deps chromium`. Os testes usam um servidor próprio na porta 3100 e cobrem CRUD, validação, HTML renderizado no servidor, paginação, falha de rede e página inexistente em desktop e mobile.

Use `npm run format` para formatar o código. A dependência transitiva PostCSS tem um override para uma versão corrigida, mantendo o Next.js na versão principal exigida pelo desafio.

## Como funciona

- **Listagem:** `/` é renderizada no servidor a cada requisição, usando o caller do tRPC para pré-carregar as primeiras 12 tarefas. As páginas seguintes são carregadas via HTTP/tRPC com `IntersectionObserver`. Um botão permite carregar mais manualmente e repetir solicitações que falharam.
- **Formulários:** `/tarefas/nova` cria uma tarefa e `/tarefas/[id]/editar` edita uma existente. Componentes funcionais e hooks controlam os campos e os estados de envio. Zod compartilha as regras entre frontend e backend: título obrigatório após remover espaços, até 120 caracteres; descrição opcional, até 2.000 caracteres.
- **Feedback:** mensagens de sucesso e erro, estados de carregamento, confirmação de exclusão e páginas de erro e de tarefa inexistente. Os formulários têm labels, identificação de campos inválidos e avisos acessíveis.
- **API:** `/api/trpc/[trpc]` expõe `tarefas.listar`, `tarefas.obter`, `tarefas.criar`, `tarefas.atualizar` e `tarefas.deletar`. `listar` aceita `limit` (1–50, padrão 12) e `cursor`, retornando `items`, `nextCursor` e `total`. O contrato é inferido no cliente pelo TypeScript.
- **Modelo:** `id` UUID, `titulo`, `descricao` opcional e `dataCriacao` em ISO 8601. Novas tarefas aparecem primeiro. Um cursor sequencial interno permite continuar a paginação mesmo que uma tarefa já carregada seja excluída.
- **Memória:** um `Map` compartilhado no processo Node.js mantém os registros, inclusive durante hot reload local. O estado é perdido ao reiniciar e não é compartilhado entre processos ou instâncias. Use uma única instância Node.js para testar; hospedagens serverless podem manter listas diferentes em cada instância. Essa escolha atende ao armazenamento em memória solicitado.

## Estrutura

```text
src/app/          Páginas, layout, estilos e handler HTTP do tRPC
src/components/  Listagem e formulário de tarefas
src/lib/         Schema compartilhado e cliente tRPC
src/server/      Router tRPC e armazenamento em memória
tests/           Testes do backend e dos fluxos no navegador
```

A aplicação usa CSS próprio e fontes do sistema, sem serviços externos nem dados pessoais de exemplo. O arquivo `CHALLENGE.md` permanece como fonte da verdade dos requisitos. A versão principal do Next.js foi mantida em 15 conforme o contexto do desafio; as versões resolvidas das dependências estão registradas em `package-lock.json`.

## Entrega

O código deve ser enviado para um repositório público no GitHub. Antes de publicar, use apenas dados fictícios e mantenha informações sensíveis fora do repositório. Os arquivos `.env*`, builds e dependências locais estão ignorados pelo Git.

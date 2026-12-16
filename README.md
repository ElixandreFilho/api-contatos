# API de Contatos

API REST para cadastrar, listar, atualizar e excluir contatos (nome e telefone), feita com **Node.js, Express, TypeScript e MySQL**.

Projeto desenvolvido como teste técnico para a vaga de Desenvolvedor Back End Jr na PortData / Port Louis.

## Sumário

- [Tecnologias](#tecnologias)
- [Pré-requisitos](#pré-requisitos)
- [Como rodar](#como-rodar)
- [Como conectar ao MySQL](#como-conectar-ao-mysql)
- [Endpoints](#endpoints)
- [Regras de validação](#regras-de-validação)
- [Testes](#testes)
- [Scripts disponíveis](#scripts-disponíveis)
- [Estrutura de pastas e arquitetura](#estrutura-de-pastas-e-arquitetura)
- [Decisões técnicas](#decisões-técnicas)

## Tecnologias

| Para quê            | Ferramenta                                                                |
| ------------------- | ------------------------------------------------------------------------- |
| Runtime e linguagem | Node.js 22 LTS, TypeScript 6 (modo `strict`)                              |
| Servidor HTTP       | Express 5                                                                 |
| Banco de dados      | MySQL 8, com `mysql2/promise` (pool de conexões e queries parametrizadas) |
| Validação           | zod (body, parâmetros de rota e variáveis de ambiente)                    |
| Configuração        | dotenv (arquivo `.env`)                                                   |
| Testes              | Jest, ts-jest e supertest                                                 |
| Qualidade           | ESLint (typescript-eslint) e Prettier                                     |
| Desenvolvimento     | tsx (reinicia o servidor a cada alteração)                                |
| Banco local         | Docker Compose (opcional)                                                 |

## Pré-requisitos

- **Node.js 20.19 ou mais recente.** O arquivo `.nvmrc` aponta para a versão 22; quem usa nvm pode rodar `nvm use`.
- **Um MySQL 8**, de uma destas formas:
  - **Docker** (recomendado): o projeto já traz um `docker-compose.yml` que sobe o banco com um comando;
  - ou um **MySQL instalado na máquina**.

## Como rodar

**1. Clonar o repositório e instalar as dependências**

```bash
git clone https://github.com/ElixandreFilho/api-contatos.git
cd api-contatos
npm install
```

**2. Criar o arquivo `.env` a partir do modelo**

```bash
cp .env.example .env
```

No PowerShell do Windows: `Copy-Item .env.example .env`.

Os valores do modelo já funcionam com o MySQL do Docker. Se for usar um MySQL instalado na máquina, ajuste usuário e senha (veja [Como conectar ao MySQL](#como-conectar-ao-mysql)).

**3. Subir o MySQL**

Com Docker:

```bash
docker compose up -d --wait
```

O `--wait` só termina quando o banco já está pronto para receber conexões. O Compose lê o mesmo `.env` da aplicação, então a senha, a porta e o nome do banco ficam iguais nos dois lados.

Com um MySQL local, basta garantir que ele está rodando.

**4. Criar o banco e a tabela**

```bash
npm run db:setup
```

O script usa as credenciais do `.env` para criar o banco (`DB_NAME`) e a tabela `contatos`. Não é preciso ter o cliente `mysql` na linha de comando, e o script pode ser executado mais de uma vez sem problema.

**5. Iniciar a API**

```bash
npm run dev
```

A API fica disponível em `http://localhost:3000` (ou na porta definida em `PORT`).

Para rodar a versão compilada, como em produção:

```bash
npm run build
npm start
```

Para parar o MySQL do Docker, use `docker compose down`. Os dados continuam guardados para a próxima vez; para apagá-los também, use `docker compose down -v`.

## Como conectar ao MySQL

A conexão é configurada no arquivo `.env`:

| Variável      | O que é                                                | Valor do modelo     |
| ------------- | ------------------------------------------------------ | ------------------- |
| `PORT`        | Porta em que a API vai escutar                         | `3000`              |
| `DB_HOST`     | Endereço do servidor MySQL                             | `localhost`         |
| `DB_PORT`     | Porta do MySQL                                         | `3306`              |
| `DB_USER`     | Usuário do MySQL                                       | `root`              |
| `DB_PASSWORD` | Senha desse usuário (pode ficar vazia: `DB_PASSWORD=`) | `root`              |
| `DB_NAME`     | Nome do banco que será criado e usado                  | `portdata_contatos` |

- **Com Docker:** o container cria o usuário `root` com a senha de `DB_PASSWORD`. Mantenha `DB_USER=root`.
- **Mudou `DB_PASSWORD` depois de subir o banco pela primeira vez?** O MySQL do Docker só define a senha na primeira inicialização, quando cria o volume de dados. Depois disso, mudar o `.env` não altera a senha do banco, e o `npm run db:setup` responde "Acesso negado". Para aplicar a nova senha, recrie o banco com `docker compose down -v` e `docker compose up -d --wait`. Atenção: o `-v` apaga os dados.
- **Com MySQL local:** use um usuário e senha que existam na sua instalação e que tenham permissão para criar banco de dados.
- **Se a porta 3306 já estiver ocupada** (por exemplo, por outro MySQL), troque `DB_PORT` para outra porta, como `3307`. O Docker passa a publicar o banco nessa porta.

As variáveis são validadas assim que a aplicação inicia. Se alguma estiver faltando ou for inválida, a aplicação para e mostra exatamente o que corrigir:

```text
Variáveis de ambiente inválidas. Confira o arquivo .env (modelo em .env.example):
  - DB_HOST: é obrigatória
  - DB_PORT: deve estar entre 1 e 65535
```

O `npm run db:setup` também mostra mensagens claras quando o MySQL não está rodando ou quando o usuário ou a senha estão errados.

## Endpoints

URL base: `http://localhost:3000`

Os exemplos abaixo usam `curl` num terminal bash (Linux, macOS ou Git Bash). No Windows, veja os comandos equivalentes em [Testando no Windows](#testando-no-windows).

| Método   | Rota            | O que faz                   | Sucesso             |
| -------- | --------------- | --------------------------- | ------------------- |
| `POST`   | `/contatos`     | Cria um contato             | `201` com o contato |
| `GET`    | `/contatos`     | Lista todos os contatos     | `200` com a lista   |
| `PATCH`  | `/contatos/:id` | Atualiza nome e/ou telefone | `200` com o contato |
| `DELETE` | `/contatos/:id` | Exclui um contato           | `204` sem corpo     |

### Formato do contato

```json
{
  "id": 1,
  "nome": "José Ricardo Almeida",
  "telefone": "85999998888",
  "createdAt": "2026-12-16T13:07:53.000Z",
  "updatedAt": "2026-12-16T13:07:53.000Z"
}
```

As datas são devolvidas em UTC, no formato ISO 8601.

### Formato dos erros

Todas as rotas devolvem erros no mesmo formato. O campo `details` aparece apenas em erros de validação, com uma entrada por campo:

```json
{
  "error": {
    "message": "Dados inválidos",
    "details": [{ "field": "nome", "message": "O nome deve ter pelo menos 2 palavras" }]
  }
}
```

| Situação                                                                    | Status |
| --------------------------------------------------------------------------- | ------ |
| Corpo inválido, campo faltando, campo desconhecido ou JSON malformado       | `400`  |
| `id` que não é um inteiro positivo                                          | `400`  |
| `PATCH` sem nenhum campo                                                    | `400`  |
| Contato não encontrado (`PATCH` ou `DELETE`)                                | `404`  |
| Rota inexistente                                                            | `404`  |
| Corpo maior que o limite (100 KB)                                           | `413`  |
| Erro inesperado (a resposta não expõe detalhes internos, como SQL ou stack) | `500`  |

### POST /contatos

```bash
curl -X POST http://localhost:3000/contatos \
  -H "Content-Type: application/json" \
  -d '{"nome": "José Ricardo Almeida", "telefone": "(85) 99999-8888"}'
```

Resposta `201 Created`:

```json
{
  "id": 1,
  "nome": "José Ricardo Almeida",
  "telefone": "85999998888",
  "createdAt": "2026-12-16T13:07:53.000Z",
  "updatedAt": "2026-12-16T13:07:53.000Z"
}
```

O telefone é salvo apenas com dígitos.

Exemplo de erro, `400 Bad Request` ao enviar `{"nome": "Maria da Silva", "telefone": "85999998888"}`:

```json
{
  "error": {
    "message": "Dados inválidos",
    "details": [{ "field": "nome", "message": "Cada palavra do nome deve ter pelo menos 3 letras" }]
  }
}
```

### GET /contatos

```bash
curl http://localhost:3000/contatos
```

Resposta `200 OK`, ordenada por `id` (lista vazia, `[]`, quando não há contatos):

```json
[
  {
    "id": 1,
    "nome": "José Ricardo Almeida",
    "telefone": "85999998888",
    "createdAt": "2026-12-16T13:07:53.000Z",
    "updatedAt": "2026-12-16T13:07:53.000Z"
  },
  {
    "id": 2,
    "nome": "Ana Beatriz Souza",
    "telefone": "8532345678",
    "createdAt": "2026-12-16T13:08:10.000Z",
    "updatedAt": "2026-12-16T13:08:10.000Z"
  }
]
```

### PATCH /contatos/:id

Envie apenas os campos que quer alterar. Os outros continuam como estão.

```bash
curl -X PATCH http://localhost:3000/contatos/1 \
  -H "Content-Type: application/json" \
  -d '{"telefone": "(85) 3234-5678"}'
```

Resposta `200 OK`:

```json
{
  "id": 1,
  "nome": "José Ricardo Almeida",
  "telefone": "8532345678",
  "createdAt": "2026-12-16T13:07:53.000Z",
  "updatedAt": "2026-12-16T13:21:44.000Z"
}
```

Contato inexistente, `404 Not Found`:

```json
{ "error": { "message": "Contato 999 não encontrado" } }
```

### DELETE /contatos/:id

```bash
curl -i -X DELETE http://localhost:3000/contatos/1
```

Resposta `204 No Content`, sem corpo. Se o contato não existir, a resposta é `404`, no mesmo formato do `PATCH`.

O enunciado pede uma mensagem de sucesso junto com o status `204`, mas pela especificação HTTP uma resposta `204` não tem corpo. O próprio status já indica que a exclusão deu certo. Veja a explicação em [Decisões técnicas](#decisões-técnicas).

### Testando no Windows

No PowerShell, `curl` não é o mesmo programa do Linux. Use os comandos nativos:

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/contatos `
  -ContentType 'application/json; charset=utf-8' `
  -Body '{"nome": "José Ricardo Almeida", "telefone": "(85) 99999-8888"}'

Invoke-RestMethod -Uri http://localhost:3000/contatos

Invoke-RestMethod -Method Patch -Uri http://localhost:3000/contatos/1 `
  -ContentType 'application/json; charset=utf-8' `
  -Body '{"telefone": "(85) 3234-5678"}'

Invoke-WebRequest -Method Delete -Uri http://localhost:3000/contatos/1 -UseBasicParsing
```

- O `charset=utf-8` é necessário: sem ele, o PowerShell envia os acentos noutra codificação, e um nome como "José" é recusado.
- No Git Bash, o `curl` tem o mesmo problema com acentos digitados direto no comando. Nesse caso, salve o corpo num arquivo UTF-8 e envie com `--data-binary @arquivo.json`.
- Também é possível testar com o Postman ou o Insomnia.

## Regras de validação

Antes de validar, a API **normaliza** os dados. O que vai para o banco é sempre a versão normalizada.

### nome

Obrigatório no `POST` e opcional no `PATCH`.

- **Normalização:** remove os espaços das pontas e troca espaços repetidos por um só. `"  José   Ricardo "` vira `"José Ricardo"`.
- Deve ter **pelo menos duas palavras**.
- **Cada palavra** deve ter **pelo menos 3 letras**.
- Aceita **somente letras**, inclusive acentuadas (á, ç, õ...). Números, hífen, apóstrofo e símbolos são recusados.
- No máximo **120 caracteres**.

| Exemplo                | Resultado                                                                  |
| ---------------------- | -------------------------------------------------------------------------- |
| `José Ricardo Almeida` | aceito                                                                     |
| `Conceição Araújo`     | aceito                                                                     |
| `José`                 | recusado: só uma palavra                                                   |
| `Ana Li`               | recusado: "Li" tem 2 letras                                                |
| `Maria da Silva`       | recusado: "da" tem 2 letras (veja [Decisões técnicas](#decisões-técnicas)) |
| `Ana-Luíza Souza`      | recusado: hífen                                                            |
| `João 123`             | recusado: números                                                          |

### telefone

Obrigatório no `POST` e opcional no `PATCH`.

- **Normalização:** aceita dígitos, espaços, parênteses, ponto e hífen, e guarda **somente os dígitos**.
- Depois de normalizado, deve ter **10 ou 11 dígitos**: DDD + número, fixo ou celular.
- O **DDD não pode começar com 0**.

| Exemplo             | Resultado                             |
| ------------------- | ------------------------------------- |
| `(85) 99999-8888`   | aceito, salvo como `85999998888`      |
| `85 99999-8888`     | aceito, salvo como `85999998888`      |
| `8532345678`        | aceito (fixo)                         |
| `859999`            | recusado: poucos dígitos              |
| `05999998888`       | recusado: DDD começa com 0            |
| `+55 85 99999-8888` | recusado: código do país não é aceito |
| `85abc999998888`    | recusado: contém letras               |

### Corpo da requisição e id

- Campos desconhecidos (por exemplo, `email`) são recusados com `400`, no `POST` e no `PATCH`.
- O `PATCH` precisa de **pelo menos um** dos campos: `nome` ou `telefone`.
- O `id` da rota deve ser um **número inteiro positivo**. `abc`, `0`, `-1` e `1.5` são recusados com `400`.

## Testes

```bash
npm test               # roda todos os testes
npm run test:coverage  # roda os testes e gera o relatório de cobertura em coverage/
```

**Os testes não precisam do MySQL.** As rotas são testadas com um repositório em memória, então `npm test` funciona logo depois do `npm install`.

- **Unitários** (`tests/unit`): regras de validação do nome, do telefone, do `PATCH` e do `id`, e as regras de negócio do service, incluindo o erro 404 ao atualizar ou excluir um contato inexistente.
- **Integração** (`tests/integration`): cada rota é chamada pelo supertest, cobrindo os casos de sucesso e os erros `400`, `404`, `413`, `500`, o `204` sem corpo, JSON malformado e rota inexistente.

O relatório de cobertura lista todos os arquivos de `src/`, inclusive os que dependem do banco (`env.ts`, `connection.ts` e `mysql-contact.repository.ts`). Esses aparecem sem cobertura porque os testes, de propósito, não usam um MySQL de verdade.

## Scripts disponíveis

| Comando                 | O que faz                                              |
| ----------------------- | ------------------------------------------------------ |
| `npm run dev`           | Inicia a API e reinicia a cada alteração no código     |
| `npm run build`         | Compila o TypeScript para `dist/`                      |
| `npm start`             | Inicia a versão compilada (rode `npm run build` antes) |
| `npm run db:setup`      | Cria o banco e a tabela usando o `.env`                |
| `npm test`              | Roda os testes                                         |
| `npm run test:coverage` | Roda os testes com relatório de cobertura              |
| `npm run lint`          | Verifica o código com o ESLint                         |
| `npm run format`        | Formata o código com o Prettier                        |

## Estrutura de pastas e arquitetura

```text
.
├── docker-compose.yml              # MySQL 8 para rodar localmente
├── .env.example                    # modelo das variáveis de ambiente
├── sql/schema.sql                  # SQL de criação do banco e da tabela
├── scripts/setup-database.ts       # script do npm run db:setup
├── src/
│   ├── config/env.ts               # carrega e valida o .env
│   ├── database/connection.ts      # pool de conexões MySQL
│   ├── modules/contacts/           # tudo sobre contatos
│   │   ├── contact.routes.ts       # rotas → validação → controller
│   │   ├── contact.schemas.ts      # regras de validação (zod)
│   │   ├── contact.controller.ts   # HTTP ↔ service
│   │   ├── contact.service.ts      # regras de negócio
│   │   ├── contact.repository.ts   # contrato do repositório (interface)
│   │   ├── mysql-contact.repository.ts  # implementação com MySQL (único lugar com SQL)
│   │   └── contact.types.ts        # tipos do domínio
│   ├── shared/
│   │   ├── errors/                 # AppError e NotFoundError
│   │   ├── http/http-status.ts     # códigos HTTP nomeados
│   │   └── middlewares/            # validação, rota inexistente e tratamento de erros
│   ├── app.ts                      # monta o Express (sem iniciar o servidor)
│   └── server.ts                   # conecta ao banco, inicia o servidor e cuida do encerramento
└── tests/
    ├── unit/                       # testes de validação e do service
    ├── integration/                # testes das rotas com supertest
    └── support/                    # repositório em memória usado nos testes
```

Uma requisição percorre as camadas nesta ordem:

```text
rota → validate-request → controller → service → repository → MySQL
```

- **Rotas** apenas ligam o método e o caminho à validação e ao controller.
- **validate-request** valida o corpo e os parâmetros com zod. Se algo estiver errado, responde `400`; se estiver certo, entrega os dados já normalizados ao controller.
- **Controller** traduz HTTP para o service e define o status da resposta. Não tem regra de negócio nem SQL.
- **Service** guarda as regras de negócio, como lançar `NotFoundError` quando o contato não existe. Não conhece o Express.
- **Repository** é o único lugar com SQL. O service depende só da interface `ContactRepository`.
- **error-handler** é o único lugar que transforma erros em respostas HTTP, sempre no mesmo formato.

## Decisões técnicas

Como o código não tem comentários (requisito do teste), as decisões que precisam de explicação estão registradas aqui.

### Sobre o comportamento da API

- **`DELETE` responde `204` sem corpo.** O enunciado pede "mensagem de sucesso com status 204", mas a especificação HTTP ([RFC 9110, seção 15.3.5](https://www.rfc-editor.org/rfc/rfc9110#section-15.3.5)) define que uma resposta `204 No Content` não tem corpo, e clientes HTTP descartam qualquer conteúdo enviado nela. O sucesso fica comunicado pelo próprio status `204`.
- **Regra do nome lida ao pé da letra.** O enunciado pede "mínimo de duas palavras, cada uma com pelo menos 3 letras". Por isso, nomes com preposições curtas, como **"Maria da Silva"**, são recusados por causa do "da". Uma alternativa seria ignorar preposições (da, de, do, dos...), mas isso mudaria a regra pedida. Pelo mesmo motivo, hífen e apóstrofo não são aceitos: o requisito fala em letras.
- **Acentos são normalizados.** O nome é convertido para a forma Unicode NFC antes de validar. Sem isso, "José" digitado com o acento como caractere separado (comum em alguns teclados e sistemas) seria recusado e gravado de forma diferente.
- **Telefone normalizado e com caracteres limitados.** Aceitar formatos como `(85) 99999-8888` deixa a API mais prática; guardar apenas os dígitos mantém o banco padronizado. Letras são recusadas em vez de removidas: `85abc999998888` provavelmente é um erro de digitação e não deveria virar um telefone válido. O código do país (`+55`) também é recusado, porque o formato pedido é DDD + número.
- **`PATCH` parcial.** Só os campos enviados são alterados, o que é o significado do `PATCH`. O corpo vazio é recusado, porque não haveria o que atualizar. No banco, a atualização é feita com uma única query fixa (`SET nome = COALESCE(?, nome), ...`), sem montar SQL conforme os campos recebidos.
- **Campos desconhecidos são recusados no `POST` e no `PATCH`.** Isso evita que um erro de digitação, como `telefoni`, passe despercebido.
- **Um único formato de erro.** Todo erro passa pelo `error-handler` e sai como `{ "error": { "message", "details?" } }`. Erros inesperados devolvem só uma mensagem genérica; o erro real vai para o log do servidor.

### Sobre a arquitetura e as ferramentas

- **TypeScript.** O enunciado pede Node.js; optei por TypeScript em modo `strict` porque a tipagem pega erros em tempo de compilação, e os tipos de entrada vêm direto dos schemas zod, então validação e tipos nunca ficam diferentes. A versão está fixada em 6.0 porque é a mais recente compatível com o `typescript-eslint` e o `ts-jest`.
- **Sem ORM.** Com uma tabela e cinco operações, SQL explícito com `mysql2` é mais simples, mais transparente e mostra o domínio do banco. Todas as queries são parametrizadas (`?`). O nome do banco, que não pode ser parâmetro, é validado no `.env` (só letras, números e `_`) e escapado como identificador.
- **Injeção de dependência para testes.** O `createApp({ contactRepository })` recebe o repositório pronto. Em produção, o `server.ts` passa o repositório MySQL; nos testes, entra um repositório em memória com a mesma interface. Por isso os testes não precisam de banco. Da mesma forma, a função de log de erros é injetada, o que mantém o `console` restrito ao `server.ts`.
- **Variáveis de ambiente validadas na inicialização.** Uma configuração errada falha logo, com mensagem clara, em vez de causar um erro confuso na primeira requisição.
- **Encerramento gracioso.** Ao receber `SIGINT` (Ctrl+C) ou `SIGTERM`, o servidor para de aceitar conexões, termina as requisições em andamento e fecha o pool do MySQL. Se demorar mais de 10 segundos, força a saída.
- **Datas em UTC.** O MySQL devolve colunas `TIMESTAMP` no fuso horário da sessão, que por padrão é o do sistema. Por isso, cada conexão do pool define `time_zone = '+00:00'` ao ser aberta, e o driver lê as datas como UTC. Assim, `createdAt` e `updatedAt` ficam corretos tanto no MySQL do Docker quanto num MySQL instalado numa máquina com outro fuso, como o -03:00 do Brasil.
- **Autenticação do MySQL 8 em conexões locais.** O MySQL 8 usa o método `caching_sha2_password`, que em conexões sem TLS precisa buscar a chave pública do servidor. O driver bloqueia isso por padrão, e o resultado era falha ao conectar num MySQL recém-iniciado. A busca da chave fica liberada **somente** quando `DB_HOST` é local (`localhost`, `127.0.0.1` ou `::1`), onde não há rede para alguém interceptar. Para bancos remotos, o bloqueio continua, e o caminho certo é usar TLS.
- **Código sem comentários, garantido pelo lint.** Além das regras do `typescript-eslint` em modo estrito, o ESLint tem uma regra local que acusa qualquer comentário em `src/`, `scripts/` e `tests/`. Também proíbe `any` e `console` fora do `server.ts` e dos scripts. Os códigos HTTP ficam nomeados em `http-status.ts`, para não haver números soltos no código.
- **Jest com `ts-node`.** O Jest precisa do `ts-node` para ler o `jest.config.ts` em versões do Node sem suporte nativo a TypeScript, como a 20. O arquivo termina com `module.exports` porque o projeto é CommonJS; assim o Node 22.18+ carrega a configuração direto, sem avisos.
- **Avisos do `npm audit`.** Há avisos de severidade moderada nos pacotes `glob` e `minimatch`, que vêm por dentro do Jest e são usados apenas em desenvolvimento. As dependências de produção não têm vulnerabilidades conhecidas (`npm audit --omit=dev`).

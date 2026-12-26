# My Wallet

Controle financeiro pessoal para Android, iPhone e web: quanto sobra depois das contas. (Nome provisório.)

## O que já faz

Bancos e saldos, transferências, entradas e contas a pagar (avulsas ou mensais), gastos do dia a dia,
próximos vencimentos, painel com gráficos, histórico com busca, verificação em duas etapas,
exportação e exclusão dos dados.

Ainda não faz: cartão de crédito e parcelas, importação de extrato, limites, metas e projeção.

## Rodar no computador

Precisa de Node 22.13 ou mais novo e pnpm 10. Não precisa de Docker nem de banco instalado.

```
pnpm install
pnpm build:web
pnpm start
```

Abra http://localhost:3333 e escolha **Primeiro uso: criar acesso**. O cadastro fecha depois do primeiro usuário.

## Usar no celular (mesma rede Wi-Fi)

Crie o acesso no computador antes. Depois rode `pnpm start:lan` e descubra o IP do computador com `ipconfig`.

- **Pelo navegador:** abra `http://IP-DO-COMPUTADOR:3333` e use "Adicionar à Tela de Início".
- **Pelo Expo Go (app nativo):** em outro terminal rode `pnpm app` e leia o QR code com o Expo Go (SDK 58).

Na rede local a conexão é `http`, sem criptografia: use só em Wi-Fi de confiança.
Para usar fora de casa é preciso publicar o servidor com HTTPS e `COOKIE_SECURE=true`.

## Onde ficam os dados

Na pasta `data/` (banco e chave de cifragem), que não vai para o Git. Para fazer backup, pare o servidor e copie a pasta.
Os arquivos do banco não são cifrados: proteja o computador.

## Desenvolvimento

| Comando | O que faz |
|---|---|
| `pnpm api` | API com recarga automática |
| `pnpm app` | Expo (tecle `w` para a web) |
| `pnpm test` | Testes do domínio e da API |
| `pnpm typecheck` | Tipos de todos os pacotes |
| `pnpm build:web && pnpm e2e` | Fluxo completo no navegador |

| Variável | Padrão | Para quê |
|---|---|---|
| `PORT`, `HOST` | `3333`, `127.0.0.1` | Endereço da API |
| `DATABASE_URL` | vazio | Usar um PostgreSQL no lugar do banco embutido |
| `DATA_DIR` | `data/` | Pasta dos dados |
| `APP_KEY` | gerada em `data/app.key` | 64 caracteres hexadecimais; cifra o segredo do 2FA |
| `ALLOW_SIGNUP` | `false` | Permitir novos cadastros |
| `COOKIE_SECURE` | `false` | Ligar quando houver HTTPS |

## Documentação

- [Arquitetura e como adicionar uma funcionalidade](docs/arquitetura.md)
- [Planejamento e roadmap](docs/superpowers/specs/2026-12-26-controle-financeiro-design.md)

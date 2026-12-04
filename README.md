# Peaches

Plataforma de treino pessoal da Daniela. Treinos diários de 10 a 20 minutos gerados à medida, ligados ao Strava, à Zepp (Helio Strap) e à balança de bioimpedância Amazfit.

## O que faz

- **Treino do dia**: circuito de 10, 15 ou 20 minutos com aquecimento, bloco principal e retorno à calma. Escolhe as zonas (glúteos, pernas, core, braços e costas, cardio, mobilidade) ou deixa a Peaches decidir com base nos objetivos, no que foi menos treinado na semana e na carga do Strava de ontem.
- **Adaptação**: depois de cada treino a Daniela diz se foi leve, na medida ou duro. O nível (1 a 5) ajusta tempos de trabalho/descanso e dificuldade dos exercícios. Respeita material disponível e cuidados (joelhos, lombar, pulsos, sem saltos).
- **Prontidão**: pontuação diária a partir do sono, frequência cardíaca de repouso e carga do dia anterior. Dia mau = treino mais suave e mobilidade.
- **Dicas diárias**: sono, passos, recuperação depois de atividades fortes no Strava, proteína e água calculadas pelo peso da balança, tendências de gordura e músculo.
- **Player**: temporizador em ecrã inteiro, voz em português, bips de contagem, aviso para trocar de lado, ecrã sempre ligado.
- **Progresso e Corpo**: sequência de dias, minutos por semana (Peaches e Strava), equilíbrio por zona, histórico, gráficos de peso, gordura, músculo e água, sono de 14 noites, passos.

## Como os dados entram

| Fonte | Caminho |
| --- | --- |
| Strava | OAuth oficial (só leitura). Sincroniza sozinho de hora a hora. |
| Helio Strap (treinos) | Zepp, Perfil, Adicionar contas, Strava. Os treinos passam pelo Strava. |
| Helio Strap (sono, FC, passos) e balança Amazfit | A Zepp não tem API pública. Exportação de dados da conta Zepp (CSV), importada no separador Ligações. Pesagens também podem ser registadas à mão. |

## Arquitetura

- `src/` app React + TypeScript (Vite). Local-first: funciona sem servidor, dados no navegador.
- `worker/index.ts` Cloudflare Worker: serve a app, guarda o segredo do Strava, faz OAuth e refresh de tokens, e sincroniza o estado em KV para telemóvel e computador verem o mesmo. Protegido por código de acesso.

## Publicar (Cloudflare, plano grátis)

1. Criar a app no Strava em https://www.strava.com/settings/api. Em "Authorization Callback Domain" pôr o domínio final (por exemplo `peaches.<conta>.workers.dev`).
2. Instalar e entrar:
   ```bash
   npm install
   npx wrangler login
   npx wrangler kv namespace create PEACHES   # copiar o id para wrangler.toml
   ```
3. Segredos:
   ```bash
   npx wrangler secret put STRAVA_CLIENT_ID
   npx wrangler secret put STRAVA_CLIENT_SECRET
   npx wrangler secret put APP_PASSCODE      # código que a Daniela usa para entrar
   npx wrangler secret put SESSION_SECRET    # texto aleatório longo
   ```
4. `npm run deploy`
5. No iPhone: abrir o link no Safari, Partilhar, Adicionar ao ecrã principal.

## Versão GitHub Pages

Build estático em `docs/` (`npm run build:pages`). Em Settings, Pages: Source "Deploy from a branch", branch `gd/practical-gauss-ooz30l`, pasta `/docs`. URL: https://rgvduarte.github.io/Peaches-/

Nesta versão não há servidor: treinos, progresso, importação da Zepp e pesagens funcionam, com dados guardados no navegador. O Strava só funciona na versão Cloudflare (precisa de guardar o segredo da app num servidor).

## Desenvolvimento

```bash
npm run dev        # app em http://localhost:5173 (sem servidor: modo local)
npm run worker:dev # app + Worker em http://localhost:8787 (criar .dev.vars com os segredos)
npm test           # verifica o gerador em 2592 combinações e o importador da Zepp
```

As dicas são orientação geral de bem-estar e não substituem aconselhamento médico.
